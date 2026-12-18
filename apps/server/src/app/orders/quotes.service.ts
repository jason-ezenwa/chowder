import { setTimeout as sleep } from 'node:timers/promises';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type {
  ChoosePaymentRequest,
  ChosenPayment,
  PaymentOption,
  PlaceOrderResult,
  QuoteOrderInput,
  QuoteResponse,
} from '@chowder/contracts';
import { Model, Types } from 'mongoose';
import { defaultAddressLabel, toSavedAddresses } from '../chowdeck/addresses/addresses.utils';
import {
  chowdeckError,
  chowdeckErrorCode,
  chowdeckRefusal,
} from '../chowdeck/chowdeck-errors';
import { CHOWDECK_TOOLS } from '../chowdeck/chowdeck.constants';
import { parseObjectId } from '../common/object-id';
import { ChowdeckService } from '../chowdeck/chowdeck.service';
import { McpClientService } from '../chowdeck/mcp/mcp-client.service';
import { decryptJson, encryptJson } from '../chowdeck/token-cipher';
import type { SessionContext } from '../common/common.types';
import { errorName } from '../common/error-name';
import {
  parseCart,
  parseCheckout,
  parseCheckoutStatus,
  parseConfirmedOrderId,
  parsePaymentOptions,
} from './chowdeck-order-shapes';
import { orderError, paymentRefusedError } from './order-errors';
import {
  CHECKOUT_STATUS_ATTEMPTS,
  CHECKOUT_STATUS_INTERVAL_MS,
  DEFAULT_CURRENCY,
} from './orders.constants';
import { OrdersService } from './orders.service';
import type { CheckoutSecret, CheckoutTarget, ParsedCheckout } from './orders.types';
import {
  defaultPayment,
  offeredPayment,
  paymentRefusal,
  quoteExpiry,
  toPlacedResult,
  withoutWallet,
  toQuoteResponse,
} from './orders.utils';
import { Quote, QuoteDocument } from './quote.schema';

// What quote_order tells the model: the quote to talk about, never the token.
export type QuoteForAgent =
  | {
      payable: true;
      quote_id: string;
      restaurant: string;
      lines: QuoteResponse['lines'];
      fees: QuoteResponse['fees'];
      total: number;
      payment: string;
    }
  | { payable: false }
  // The cart id isn't the restaurant's active cart.
  | { payable: false; cart_not_found: true };

// Prepares Chowdeck checkouts for the chat's confirmation card and confirms
// one only after the user approved it. Logs carry ids and amounts only.
@Injectable()
export class QuotesService {
  private readonly logger = new Logger(QuotesService.name);

  constructor(
    @InjectModel(Quote.name) private readonly quoteModel: Model<QuoteDocument>,
    private readonly mcpClientService: McpClientService,
    private readonly chowdeckService: ChowdeckService,
    private readonly ordersService: OrdersService,
  ) {}

  // The cart's quote with the default payment, stored for the card.
  async prepare(
    context: SessionContext,
    messageId: string,
    input: QuoteOrderInput,
  ): Promise<QuoteForAgent> {
    const { userId } = context;

    const cart = parseCart(
      await this.call(userId, CHOWDECK_TOOLS.getCart, {
        vendor_id: input.vendor_id,
      }),
    );

    if (!cart || cart.id !== input.cart_id) {
      this.logger.log('Quote cart not found', context);
      return { payable: false, cart_not_found: true };
    }

    const promoCodes = input.voucher_code ? [input.voucher_code] : [];
    const prepared = await this.prepareWithFallback(
      userId,
      { cartId: input.cart_id, addressId: input.address_id, promoCodes },
      parsePaymentOptions(
        await this.call(userId, CHOWDECK_TOOLS.paymentOptions, {
          currency: DEFAULT_CURRENCY,
          amount: cart.total ?? 0,
        }),
      ),
    );

    if (!prepared) {
      this.logger.log('Quote not payable', context);
      return { payable: false };
    }

    const { checkout, payment, options } = prepared;

    const fields = new Quote();
    fields.user = new Types.ObjectId(userId);
    fields.source = { sessionId: new Types.ObjectId(context.sessionId), messageId };
    fields.cartId = input.cart_id;
    fields.address = {
      id: input.address_id,
      label: await this.addressLabel(userId, input.address_id),
    };
    fields.restaurant = { id: input.vendor_id, name: input.restaurant_name };
    Object.assign(fields, this.checkoutFields(checkout));
    fields.payment = payment;
    fields.paymentOptions = options;
    fields.promoCodes = promoCodes;
    fields.status = 'open';
    fields.order = null;

    const quote = await new this.quoteModel(fields).save();

    this.logger.log('Quote prepared', {
      ...context,
      quoteId: quote.id,
      total: checkout.total,
      method: payment.method,
    });

    return {
      payable: true,
      quote_id: quote.id,
      restaurant: input.restaurant_name,
      // Plain values: the stored arrays can't be cloned into the reply.
      lines: checkout.lines,
      fees: checkout.fees,
      total: checkout.total,
      payment: payment.label,
    };
  }

  async get(userId: string, id: string): Promise<QuoteResponse> {
    return toQuoteResponse(await this.find(userId, id));
  }

  async choosePayment(
    userId: string,
    id: string,
    { method, paymentMethodId }: ChoosePaymentRequest,
  ): Promise<QuoteResponse> {
    const quote = await this.findOpen(userId, id);
    const payment = offeredPayment(quote.paymentOptions, method, paymentMethodId);

    if (!payment) throw orderError('payment-not-offered');

    return this.reprepare(quote, payment, quote.paymentOptions);
  }

  // A fresh quote for the same cart, after the old one expired.
  async refresh(userId: string, id: string): Promise<QuoteResponse> {
    const quote = await this.findOpen(userId, id);

    const options = parsePaymentOptions(
      await this.call(userId, CHOWDECK_TOOLS.paymentOptions, {
        currency: quote.currency,
        amount: quote.total,
      }),
    );

    const payment =
      offeredPayment(options, quote.payment.method, quote.payment.id) ??
      defaultPayment(options);

    if (!payment) throw orderError('payment-not-offered');

    return this.reprepare(quote, payment, options);
  }

  // Runs once the user tapped Confirm. Only the call that moves the quote
  // from open to placing reaches confirm_checkout, so it runs at most once.
  async place(context: SessionContext, id: string): Promise<PlaceOrderResult> {
    const { userId, sessionId } = context;
    const quote = await this.find(userId, id);

    if (!quote.source.sessionId.equals(sessionId)) {
      throw new NotFoundException('Quote not found');
    }

    if (quote.status !== 'open') return this.closedResult(quote);
    if (quote.expiresAt.getTime() <= Date.now()) return { status: 'expired' };

    const claimed = await this.quoteModel.findOneAndUpdate(
      { _id: quote._id, status: 'open' },
      { $set: { status: 'placing' } },
      { returnDocument: 'after' },
    );

    if (!claimed) return this.closedResult(await this.find(userId, id));

    const secret = decryptJson<CheckoutSecret>(
      this.chowdeckService.providerDeps.tokenKey,
      claimed.checkout,
    );

    const startedAt = Date.now();
    let chowdeckOrderId: number | null;

    try {
      chowdeckOrderId = parseConfirmedOrderId(
        await this.call(userId, CHOWDECK_TOOLS.confirmCheckout, {
          checkout_id: secret.checkoutId,
          fingerprint: secret.fingerprint,
          confirmed: true,
        }),
      );
    } catch (error) {
      return this.confirmFailed(context, claimed, error);
    }

    if (chowdeckOrderId === null) {
      await this.settle(context, claimed, 'unknown', startedAt);
      return { status: 'unknown' };
    }

    const payment = await this.paymentOutcome(userId, chowdeckOrderId);

    if (payment.failed) {
      await this.settle(context, claimed, 'failed', startedAt);
      return claimed.payment.method === 'card'
        ? { status: 'card-refused', reason: payment.reason }
        : { status: 'payment-failed', reason: payment.reason };
    }

    // Chowdeck has the order now: a failure saving it must never read as
    // "try again", or a second real order follows.
    try {
      const order = await this.ordersService.record(userId, claimed, chowdeckOrderId);

      await this.quoteModel.updateOne(
        { _id: claimed._id },
        { $set: { status: 'placed', order: order._id } },
      );

      this.logger.log('Order placed', {
        ...context,
        quoteId: claimed.id,
        orderId: order.id,
        paid: payment.paid,
        durationMs: Date.now() - startedAt,
      });

      return { ...toPlacedResult(order), paid: payment.paid };
    } catch (error) {
      this.logger.error('Placed order not saved', {
        ...context,
        quoteId: claimed.id,
        error: errorName(error),
      });
      await this.settle(context, claimed, 'unknown', startedAt);
      return { status: 'unknown' };
    }
  }

  private async confirmFailed(
    context: SessionContext,
    quote: QuoteDocument,
    error: unknown,
  ): Promise<PlaceOrderResult> {
    const code = chowdeckErrorCode(error);

    // Refused before reaching Chowdeck: nothing was submitted, so the quote
    // can be confirmed again after the user signs back in.
    if (code === 'chowdeck-not-connected' || code === 'chowdeck-reconnect-required') {
      await this.quoteModel.updateOne(
        { _id: quote._id, status: 'placing' },
        { $set: { status: 'open' } },
      );
      throw error;
    }

    // Chowdeck said no: nothing was placed. A refused payment says why.
    if (code === 'chowdeck-request-failed') {
      await this.settle(context, quote, 'failed', Date.now());
      const refused = chowdeckRefusal(error);
      const refusal = paymentRefusal(refused, quote.payment.method);
      if (!refusal) return { status: 'not-placed', reason: refused?.message ?? null };

      const { kind, ...detail } = refusal;
      return { status: kind, ...detail } as PlaceOrderResult;
    }

    // A timeout or an outage: it may have gone through, so never retry.
    this.logger.warn('Order confirm unclear', {
      ...context,
      quoteId: quote.id,
      error: errorName(error),
    });
    await this.settle(context, quote, 'unknown', Date.now());
    return { status: 'unknown' };
  }

  // Asks for the payment result a few times. Still pending, the order is
  // placed with paid false: Chowdeck has it, and the card may yet fail.
  private async paymentOutcome(userId: string, orderId: number) {
    for (let attempt = 1; attempt <= CHECKOUT_STATUS_ATTEMPTS; attempt++) {
      const status = await this.call(userId, CHOWDECK_TOOLS.checkoutStatus, {
        order_id: orderId,
      })
        .then(parseCheckoutStatus)
        .catch(() => null);

      if (status && (status.paid || status.failed)) return status;
      if (attempt < CHECKOUT_STATUS_ATTEMPTS) await sleep(CHECKOUT_STATUS_INTERVAL_MS);
    }

    return { paid: false, failed: false, reason: null };
  }

  private async settle(
    context: SessionContext,
    quote: QuoteDocument,
    status: 'failed' | 'unknown',
    startedAt: number,
  ): Promise<void> {
    await this.quoteModel.updateOne({ _id: quote._id }, { $set: { status } });

    this.logger.warn('Order not placed', {
      ...context,
      quoteId: quote.id,
      status,
      durationMs: Date.now() - startedAt,
    });

  }

  // What became of a quote whose result was lost. Still open means the
  // confirm never ran; still placing means it may have gone through.
  async outcome(context: SessionContext, id: string): Promise<PlaceOrderResult> {
    const quote = await this.find(context.userId, id).catch(() => null);
    if (!quote || quote.status === 'open') return { status: 'not-placed', reason: null };

    return this.closedResult(quote);
  }

  // A quote someone already acted on: say what became of it.
  private async closedResult(quote: QuoteDocument): Promise<PlaceOrderResult> {
    if (quote.status === 'placed' && quote.order) {
      const order = await this.ordersService.findOwned(quote.user, quote.order);
      if (order) return { ...toPlacedResult(order), paid: null };
    }

    return quote.status === 'failed' ? { status: 'not-placed', reason: null } : { status: 'unknown' };
  }


  private async reprepare(
    quote: QuoteDocument,
    payment: ChosenPayment,
    options: Quote['paymentOptions'],
  ): Promise<QuoteResponse> {
    const userId = quote.user.toString();
    const checkout = await this.prepareCheckout(
      userId,
      { cartId: quote.cartId, addressId: quote.address.id, promoCodes: quote.promoCodes },
      payment,
    ).catch((error: unknown) => this.paymentRefused(quote, payment, error));

    const updated = await this.quoteModel.findOneAndUpdate(
      { _id: quote._id, status: 'open' },
      { $set: { ...this.checkoutFields(checkout), payment, paymentOptions: options } },
      { returnDocument: 'after' },
    );

    if (!updated) throw orderError('quote-closed');

    this.logger.log('Quote prepared again', {
      userId,
      quoteId: quote.id,
      total: checkout.total,
      method: payment.method,
    });

    return toQuoteResponse(updated);
  }

  // Chowdeck only says the wallet is short by refusing its checkout, so the
  // wallet is then marked ineligible and the first card is tried.
  private async prepareWithFallback(
    userId: string,
    target: CheckoutTarget,
    offered: PaymentOption[],
  ): Promise<{ checkout: ParsedCheckout; payment: ChosenPayment; options: PaymentOption[] } | null> {
    let options = offered;
    let payment = defaultPayment(options);

    while (payment) {
      try {
        const checkout = await this.prepareCheckout(userId, target, payment);
        return { checkout, payment, options };
      } catch (error) {
        const short =
          paymentRefusal(chowdeckRefusal(error), payment.method)?.kind === 'wallet-short';
        if (!short) throw error;

        this.logger.log('Wallet short, trying a card', { userId });
        options = withoutWallet(options);
        payment = defaultPayment(options);
      }
    }

    return null;
  }

  // Says why Chowdeck refused the chosen payment. A short wallet is also
  // marked ineligible, so the card stops offering it.
  private async paymentRefused(
    quote: QuoteDocument,
    payment: ChosenPayment,
    error: unknown,
  ): Promise<never> {
    const refusal = paymentRefusal(chowdeckRefusal(error), payment.method);
    if (!refusal) throw error;

    if (refusal.kind === 'wallet-short') {
      await this.quoteModel.updateOne(
        { _id: quote._id, status: 'open' },
        { $set: { paymentOptions: withoutWallet(quote.toObject().paymentOptions) } },
      );
    }

    this.logger.log('Payment refused', { quoteId: quote.id, kind: refusal.kind });
    throw paymentRefusedError(refusal);
  }

  private async prepareCheckout(
    userId: string,
    { cartId, addressId, promoCodes }: CheckoutTarget,
    payment: ChosenPayment,
  ): Promise<ParsedCheckout> {
    const checkout = parseCheckout(
      await this.call(userId, CHOWDECK_TOOLS.prepareCheckout, {
        cart_id: cartId,
        address_id: addressId,
        payment_method: payment.method,
        ...(payment.method === 'card' && payment.id !== null
          ? { payment_method_id: payment.id }
          : {}),
        ...(promoCodes.length > 0 ? { promo_codes: promoCodes } : {}),
      }),
    );

    if (!checkout) {
      this.logger.warn('Checkout unreadable', { userId });
      throw chowdeckError('chowdeck-request-failed');
    }

    return checkout;
  }

  private checkoutFields(
    checkout: ParsedCheckout,
  ): Pick<Quote, 'lines' | 'fees' | 'total' | 'currency' | 'checkout' | 'expiresAt'> {
    const secret: CheckoutSecret = {
      checkoutId: checkout.checkoutId,
      fingerprint: checkout.fingerprint,
    };

    return {
      lines: checkout.lines,
      fees: checkout.fees,
      total: checkout.total,
      currency: checkout.currency,
      checkout: encryptJson(this.chowdeckService.providerDeps.tokenKey, secret),
      expiresAt: quoteExpiry(checkout.expiresAt, new Date()),
    };
  }

  // The saved address's short label, or a plain fallback when it can't be read.
  private async addressLabel(userId: string, addressId: number): Promise<string> {
    const addresses = await this.call(userId, CHOWDECK_TOOLS.savedAddresses, {})
      .then(toSavedAddresses)
      .catch(() => []);
    const address = addresses.find((saved) => saved.id === addressId);

    return address ? defaultAddressLabel(address) : 'Your Chowdeck address';
  }

  private async find(userId: string, id: string): Promise<QuoteDocument> {
    const _id = parseObjectId(id);
    const quote = _id
      ? await this.quoteModel.findOne({ _id, user: new Types.ObjectId(userId) })
      : null;

    if (!quote) throw new NotFoundException('Quote not found');
    return quote;
  }

  private async findOpen(userId: string, id: string): Promise<QuoteDocument> {
    const quote = await this.find(userId, id);
    if (quote.status !== 'open') throw orderError('quote-closed');
    return quote;
  }

  private call(
    userId: string,
    name: (typeof CHOWDECK_TOOLS)[keyof typeof CHOWDECK_TOOLS],
    args: Record<string, unknown>,
  ): Promise<unknown> {
    return this.mcpClientService.callTool(userId, name, args);
  }
}
