import type { MoneyLine, OrderLine } from '@chowder/contracts';

export type ParsedCart = {
  id: number;
  // Kobo.
  total: number | null;
};

export type ParsedCheckout = {
  checkoutId: string;
  fingerprint: string;
  expiresAt: string | null;
  lines: OrderLine[];
  fees: MoneyLine[];
  total: number;
  currency: string;
};

export type ParsedCheckoutStatus = {
  paid: boolean;
  failed: boolean;
  reason: string | null;
};

export type ParsedOrderStatus = { status: string; eta: string | null };

// The checkout token a quote holds, encrypted at rest.
export type CheckoutSecret = { checkoutId: string; fingerprint: string };

// What a checkout is prepared for, besides the payment.
export type CheckoutTarget = { cartId: number; addressId: number; promoCodes: string[] };
