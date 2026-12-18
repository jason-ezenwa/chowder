import { z } from "zod";

export const PAYMENT_METHODS = ["wallet", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const QUOTE_STATUSES = [
  "open",
  "placing",
  "placed",
  "failed",
  "unknown",
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const ORDER_ERROR_CODES = [
  "quote-closed",
  "payment-not-offered",
  "wallet-short",
  "card-refused",
] as const;
export type OrderErrorCode = (typeof ORDER_ERROR_CODES)[number];

export const ORDER_LIMITS = {
  listPageSize: 20,
  // An order this old stops refreshing, whatever its status says.
  refreshWindowMs: 6 * 60 * 60 * 1000,
  // How often the order details screen asks again while the order is unfinished.
  detailPollMs: 2 * 60 * 1000,
} as const;

const chowdeckId = z.number().int().positive();

// Our tools' inputs. The model never sees a checkout token or picks a payment.
export const quoteOrderInputSchema = z.object({
  vendor_id: chowdeckId.describe("The restaurant's Chowdeck id"),
  cart_id: chowdeckId.describe("The cart's id, from create_cart or get_cart"),
  address_id: chowdeckId.describe("The delivery address's Chowdeck id"),
  restaurant_name: z
    .string()
    .min(1)
    .max(120)
    .describe("The restaurant's name, as search showed it"),
  voucher_code: z
    .string()
    .min(1)
    .max(100)
    .optional()
    .describe("A voucher code from get_voucher_balances that the user chose to use"),
});
export type QuoteOrderInput = z.infer<typeof quoteOrderInputSchema>;

export const placeOrderInputSchema = z.object({
  quote_id: z
    .string()
    .regex(/^[a-f0-9]{24}$/)
    .describe("The quote_id quote_order returned"),
});
export type PlaceOrderInput = z.infer<typeof placeOrderInputSchema>;

export type MoneyLine = { label: string; amount: number };
export type OrderLine = { name: string; quantity: number; price: number };

export type PaymentOption = {
  method: PaymentMethod;
  // A saved card's id; none for the wallet.
  id: number | null;
  label: string;
  eligible: boolean;
};

export type ChosenPayment = Pick<PaymentOption, "method" | "id" | "label">;

// The confirmation card's data. Amounts in kobo.
export type QuoteResponse = {
  id: string;
  restaurant: { id: number; name: string };
  lines: OrderLine[];
  fees: MoneyLine[];
  total: number;
  currency: string;
  payment: ChosenPayment;
  paymentOptions: PaymentOption[];
  expiresAt: string;
  status: QuoteStatus;
};

export const choosePaymentSchema = z.object({
  method: z.enum(PAYMENT_METHODS),
  paymentMethodId: z.number().int().positive().nullable(),
});
export type ChoosePaymentRequest = z.infer<typeof choosePaymentSchema>;

// An order's progress steps, each reached by Chowdeck's own status codes, as
// get_order_status and get_order_timeline name them (seen on a real order, 18 Dec).
// A rider turning the order down sends it back to awaiting_pickup.
export const ORDER_STEPS = [
  { label: "Confirmed", codes: ["received"] },
  { label: "Preparing", codes: ["preparing", "accepted_by_driver", "awaiting_pickup"] },
  { label: "On the way", codes: ["in_transit", "arrived"] },
  { label: "Delivered", codes: ["success", "delivered", "completed"] },
] as const;

export const ON_THE_WAY_STEP = 2;
export const DELIVERED_STEP = 3;

// The step a Chowdeck status code names, or null for a code no step knows.
export function stepOfStatus(status: string): number | null {
  const code = status.trim().toLowerCase().replace(/[\s-]+/g, "_");
  const index = ORDER_STEPS.findIndex((step) => (step.codes as readonly string[]).includes(code));
  return index >= 0 ? index : null;
}

export type OrderSummary = {
  id: string;
  restaurant: { id: number; name: string };
  // The first line and how many more, for display.
  summary: string;
  // Every item once, with its total quantity, for a reorder.
  items: string;
  total: number;
  currency: string;
  status: string;
  finished: boolean;
  // The furthest of ORDER_STEPS reached; it never goes back.
  step: number;
  // Unfinished and recent: still tracked, polled and shown on top.
  live: boolean;
  eta: string | null;
  placedAt: string;
};

export type OrdersResponse = {
  orders: OrderSummary[];
  nextCursor: string | null;
};

export type OrderDetailResponse = OrderSummary & {
  lines: OrderLine[];
  fees: MoneyLine[];
  address: { label: string };
  payment: { label: string };
  chowdeckOrderId: number;
};

// What place_order tells the model.
// How Chowdeck refused a payment, from its refusal: the wallet short by an
// amount, or the card refused for its reason.
export type PaymentRefusal =
  | { kind: "wallet-short"; shortfall: number | null }
  | { kind: "card-refused"; reason: string | null };

export type PlaceOrderResult =
  | {
      status: "placed";
      order: {
        id: string;
        restaurant: string;
        total: number;
        eta: string | null;
      };
      // False while Chowdeck is still confirming the payment; null when
      // read back from an earlier result.
      paid: boolean | null;
    }
  | { status: "payment-failed"; reason: string | null }
  // Kobo the wallet is short by.
  | { status: "wallet-short"; shortfall: number | null }
  // Chowdeck's own reason, as it gave one: a locked or declined card.
  | { status: "card-refused"; reason: string | null }
  // Chowdeck refused the order; its reason when it gave one.
  | { status: "not-placed"; reason?: string | null }
  | { status: "expired" }
  | { status: "unknown" };

export const ordersQuerySchema = z.object({
  cursor: z
    .string()
    .regex(/^[a-f0-9]{24}$/)
    .optional(),
});
export type OrdersQuery = z.infer<typeof ordersQuerySchema>;
