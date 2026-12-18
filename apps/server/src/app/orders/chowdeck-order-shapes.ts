import type {
  MoneyLine,
  OrderLine,
  PaymentOption,
} from '@chowder/contracts';
import { isRecord, records, toNumber, toText, type Raw } from '../chowdeck/raw-values';
import type {
  ParsedCart,
  ParsedCheckout,
  ParsedCheckoutStatus,
  ParsedOrderStatus,
} from './orders.types';
import { DEFAULT_CURRENCY } from './orders.constants';

// Cart, payment and checkout shapes are from production. Confirm and order
// shapes are unseen until the first real order, so those try likely names.

// Every response is `{ status, data }`; some nest the object one level more.
function dataOf(result: unknown, ...nested: string[]): Raw | null {
  const data = isRecord(result) && isRecord(result.data) ? result.data : null;
  if (!data) return null;

  for (const key of nested) {
    if (isRecord(data[key])) return data[key];
  }

  return data;
}

function firstNumber(raw: Raw, keys: string[]): number | null {
  for (const key of keys) {
    const value = toNumber(raw[key]);
    if (value !== null) return value;
  }

  return null;
}

function firstText(raw: Raw, keys: string[]): string | null {
  for (const key of keys) {
    const value = toText(raw[key]);
    if (value !== null) return value;
  }

  return null;
}

// An empty cart comes back as success with no id.
export function parseCart(result: unknown): ParsedCart | null {
  const cart = dataOf(result);
  const id = cart ? toNumber(cart.id) : null;

  return cart && id !== null ? { id, total: toNumber(cart.total_price) } : null;
}

// Chowdeck lists the wallet and saved cards without saying which can pay, so
// each starts eligible; a refused wallet checkout marks the wallet otherwise.
export function parsePaymentOptions(result: unknown): PaymentOption[] {
  const data = isRecord(result) ? records(result.data) : [];

  return data.flatMap((option): PaymentOption[] => {
    const type = toText(option.type);
    const label = toText(option.pretty_name);

    if (type === 'wallet') {
      return [{ method: 'wallet', id: null, label: label ?? 'Wallet', eligible: true }];
    }

    const id = toNumber(option.id);
    if (type !== 'card' || id === null) return [];

    return [{ method: 'card', id, label: label ?? 'Saved card', eligible: true }];
  });
}

function toLine(item: Raw): OrderLine | null {
  const name = toText(item.name);
  const quantity = toNumber(item.quantity) ?? 1;
  const each = toNumber(item.price_per_quantity);

  return name === null || each === null ? null : { name, quantity, price: each * quantity };
}

const CHARGES: [string, string][] = [
  ['delivery', 'Delivery fee'],
  ['service', 'Service fee'],
  ['small_order', 'Small order fee'],
  ['containers', 'Packs'],
  ['bags', 'Bags'],
  ['safety', 'Safety fee'],
  ['tip', 'Tip'],
];

const DISCOUNTS: [string, string][] = [
  ['promo_discount', 'Promo'],
  ['item_discount', 'Discount'],
  ['voucher', 'Voucher'],
];

// The quote's amounts, leaving out the items subtotal and anything zero.
function toFees(amounts: Raw): MoneyLine[] {
  const charges = CHARGES.map(([key, label]) => ({
    label,
    amount: toNumber(amounts[key]) ?? 0,
  }));
  const discounts = DISCOUNTS.map(([key, label]) => ({
    label,
    amount: -Math.abs(toNumber(amounts[key]) ?? 0),
  }));

  return [...charges, ...discounts].filter((fee) => fee.amount !== 0);
}

export function parseCheckout(result: unknown): ParsedCheckout | null {
  const data = dataOf(result);
  const quote = data && isRecord(data.quote) ? data.quote : null;
  const amounts = quote && isRecord(quote.amounts) ? quote.amounts : null;
  if (!data || !quote || !amounts) return null;

  const checkoutId = toText(data.checkout_id);
  const fingerprint = toText(quote.fingerprint);
  const total = toNumber(amounts.total);

  if (!checkoutId || !fingerprint || total === null) return null;

  return {
    checkoutId,
    fingerprint,
    expiresAt: toText(data.expires_at),
    lines: records(quote.items)
      .map(toLine)
      .filter((line): line is OrderLine => line !== null),
    fees: toFees(amounts),
    total,
    currency: toText(quote.currency) ?? DEFAULT_CURRENCY,
  };
}

export function parseConfirmedOrderId(result: unknown): number | null {
  const data = dataOf(result, 'order');
  return data ? firstNumber(data, ['order_id', 'id']) : null;
}

const PAID = ['paid', 'success', 'successful', 'completed'];
const PAYMENT_FAILED = ['failed', 'declined', 'cancelled', 'abandoned'];

export function parseCheckoutStatus(result: unknown): ParsedCheckoutStatus {
  const data = dataOf(result, 'payment', 'order');
  const raw = data && firstText(data, ['payment_status', 'status'])?.toLowerCase();

  return {
    paid: raw ? PAID.includes(raw) : false,
    failed: raw ? PAYMENT_FAILED.includes(raw) : false,
    reason: data ? firstText(data, ['message', 'reason']) : null,
  };
}

export function parseOrderStatus(result: unknown): ParsedOrderStatus | null {
  const data = dataOf(result, 'order');
  if (!data) return null;

  const status = firstText(data, ['status', 'order_status', 'state']);

  return status
    ? {
        status,
        eta: firstText(data, ['estimated_delivery_time', 'eta', 'delivery_eta']),
      }
    : null;
}
