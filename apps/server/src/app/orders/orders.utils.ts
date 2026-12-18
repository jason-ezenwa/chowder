import {
  ORDER_LIMITS,
  stepOfStatus,
  type ChosenPayment,
  type OrderDetailResponse,
  type OrderLine,
  type OrderSummary,
  type PaymentMethod,
  type PaymentOption,
  type PaymentRefusal,
  type QuoteResponse,
} from '@chowder/contracts';
import { isRecord, toNumber } from '../chowdeck/raw-values';
import type { Types } from 'mongoose';
import {
  FINISHED_ORDER_STATUSES,
  QUOTE_FALLBACK_TTL_MS,
  STATUS_LABELS,
} from './orders.constants';
import type { Order } from './order.schema';
import type { Quote } from './quote.schema';

type WithId<T> = T & { _id: Types.ObjectId };

// The wallet when Chowdeck says it covers the order, else the first eligible
// saved card. Null when nothing is eligible.
export function defaultPayment(options: PaymentOption[]): ChosenPayment | null {
  const eligible = options.filter((option) => option.eligible);
  const choice =
    eligible.find((option) => option.method === 'wallet') ??
    eligible.find((option) => option.method === 'card');

  return choice ? { method: choice.method, id: choice.id, label: choice.label } : null;
}

// The option matching a request, if Chowdeck offers it as eligible.
export function offeredPayment(
  options: PaymentOption[],
  method: ChosenPayment['method'],
  id: number | null,
): ChosenPayment | null {
  const match = options.find(
    (option) =>
      option.eligible &&
      option.method === method &&
      (method === 'wallet' || option.id === id),
  );

  return match ? { method: match.method, id: match.id, label: match.label } : null;
}

// Chowdeck's expiry when it gives a readable one, else its 5-minute window.
export function quoteExpiry(expiresAt: string | null, now: Date): Date {
  const parsed = expiresAt ? new Date(expiresAt) : null;

  return parsed && !Number.isNaN(parsed.getTime())
    ? parsed
    : new Date(now.getTime() + QUOTE_FALLBACK_TTL_MS);
}

export function isFinishedStatus(status: string): boolean {
  return FINISHED_ORDER_STATUSES.includes(
    status.trim().toLowerCase().replace(/[\s-]+/g, '_'),
  );
}

// Unfinished and placed within the refresh window: worth asking Chowdeck.
export function needsRefresh(
  order: Pick<Order, 'finished' | 'placedAt'>,
  now: Date,
): boolean {
  return (
    !order.finished &&
    now.getTime() - order.placedAt.getTime() < ORDER_LIMITS.refreshWindowMs
  );
}

// Every item once with its total quantity, for a reorder: "Original ChickWhizz ×2, Zobo".
export function itemsList(lines: OrderLine[]): string {
  const quantities = new Map<string, number>();
  for (const { name, quantity } of lines) {
    quantities.set(name, (quantities.get(name) ?? 0) + quantity);
  }
  return [...quantities]
    .map(([name, quantity]) => (quantity > 1 ? `${name} ×${quantity}` : name))
    .join(', ');
}

// The first line, then how many more: "Original ChickWhizz + 5 more".
export function linesSummary(lines: OrderLine[]): string {
  const [first, ...rest] = lines;
  if (!first) return '';
  const lead = first.quantity > 1 ? `${first.name} ×${first.quantity}` : first.name;
  return rest.length > 0 ? `${lead} + ${rest.length} more` : lead;
}

// Our label for a code we know ("Rider on the way" for in_transit), else its words.
export function statusLabel(status: string): string {
  const label = STATUS_LABELS[status.trim().toLowerCase().replace(/[\s-]+/g, '_')];
  if (label) return label;

  const words = status.trim().replace(/[_-]+/g, ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function toQuoteResponse(quote: WithId<Quote>): QuoteResponse {
  return {
    id: quote._id.toString(),
    restaurant: quote.restaurant,
    lines: quote.lines,
    fees: quote.fees,
    total: quote.total,
    currency: quote.currency,
    payment: quote.payment,
    paymentOptions: quote.paymentOptions,
    expiresAt: quote.expiresAt.toISOString(),
    status: quote.status,
  };
}

export function toOrderSummary(order: WithId<Order>, now: Date): OrderSummary {
  return {
    id: order._id.toString(),
    restaurant: order.restaurant,
    summary: linesSummary(order.lines),
    items: itemsList(order.lines),
    total: order.total,
    currency: order.currency,
    status: statusLabel(order.status),
    // Orders saved before the step was stored, or before success counted as finished, read it from their status.
    finished: order.finished || isFinishedStatus(order.status),
    step: Math.max(order.step ?? 0, stepOfStatus(order.status) ?? 0),
    live: needsRefresh(order, now),
    eta: order.eta?.toISOString() ?? null,
    placedAt: order.placedAt.toISOString(),
  };
}

export function toOrderDetail(order: WithId<Order>, now: Date): OrderDetailResponse {
  return {
    ...toOrderSummary(order, now),
    lines: order.lines,
    fees: order.fees,
    address: { label: order.address.label },
    payment: { label: order.payment.label },
    chowdeckOrderId: order.chowdeckOrderId,
  };
}

// Chowdeck's ETA when it reads as a time.
export function toEta(value: string | null): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

// A refused checkout or payment, read as the payment's fault: Chowdeck gives
// a shortfall when the wallet can't cover it; any card refusal is the card's.
export function paymentRefusal(
  refusal: { message: string | null; data: unknown } | null,
  method: PaymentMethod,
): PaymentRefusal | null {
  if (!refusal) return null;

  const data = isRecord(refusal.data) && isRecord(refusal.data.data) ? refusal.data.data : null;
  const shortfall = data ? toNumber(data.shortfall) : null;

  if (method === 'wallet' && shortfall !== null) return { kind: 'wallet-short', shortfall };
  if (method === 'card') return { kind: 'card-refused', reason: refusal.message };

  return null;
}

// The options with the wallet marked as unable to pay.
export function withoutWallet(options: PaymentOption[]): PaymentOption[] {
  return options.map((option) =>
    option.method === 'wallet' ? { ...option, eligible: false } : option,
  );
}

// A placed order as place_order reports it, by Chowdeck's order id.
export function toPlacedResult(order: Order) {
  return {
    status: 'placed' as const,
    order: {
      id: order.chowdeckOrderId.toString(),
      restaurant: order.restaurant.name,
      total: order.total,
      eta: order.eta?.toISOString() ?? null,
    },
  };
}
