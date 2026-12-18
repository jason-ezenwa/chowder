import { HttpStatus } from '@nestjs/common';
import type { OrderErrorCode } from '@chowder/contracts';

// Chowder's users pay in naira; Chowdeck's quotes say so too.
export const DEFAULT_CURRENCY = 'NGN';

// How many unfinished orders the agent hears about each turn.
export const OPEN_ORDERS_LIMIT = 5;

// When Chowdeck's quote gives no expiry: its documented window.
export const QUOTE_FALLBACK_TTL_MS = 5 * 60 * 1000;

// After confirm_checkout, how often and how long we ask for payment status.
export const CHECKOUT_STATUS_ATTEMPTS = 3;
export const CHECKOUT_STATUS_INTERVAL_MS = 2000;

// Chowdeck statuses after which an order no longer changes. The first real
// order (18 Dec) went Preparing, Awaiting pickup, then Success once delivered.
export const FINISHED_ORDER_STATUSES = [
  'delivered',
  'completed',
  'success',
  'cancelled',
  'canceled',
  'rejected',
  'failed',
  'payment_failed',
  'refunded',
];

// Chowdeck's words that read better as ours on the Orders tab.
export const STATUS_LABELS: Record<string, string> = {
  received: 'Order received',
  accepted_by_driver: 'Rider assigned',
  awaiting_pickup: 'Ready for pickup',
  in_transit: 'Rider on the way',
  arrived: 'Rider at your door',
  success: 'Delivered',
};

export const ORDER_ERRORS: Record<
  OrderErrorCode,
  { status: HttpStatus; message: string }
> = {
  'quote-closed': {
    status: HttpStatus.CONFLICT,
    message: 'This quote can no longer change',
  },
  'payment-not-offered': {
    status: HttpStatus.BAD_REQUEST,
    message: "Chowdeck doesn't offer that payment for this order",
  },
  'wallet-short': {
    status: HttpStatus.BAD_REQUEST,
    message: "Your Chowdeck wallet doesn't cover this order",
  },
  'card-refused': {
    status: HttpStatus.BAD_REQUEST,
    message: 'Chowdeck refused this card',
  },
};
