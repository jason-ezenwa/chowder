// Fake Chowdeck order results: production shapes with made-up values, kobo.
// Confirm and order shapes are guesses until the first real order.

export const ORDER_VENDOR_ID = 174948;
export const ORDER_CART_ID = 90210;
export const ORDER_ITEM_ID = 5551;
export const ORDER_ADDRESS_ID = 501;
export const ORDER_CARD_ID = 31;
export const CHOWDECK_ORDER_ID = 777001;

const CART_ITEM = {
  item_id: ORDER_ITEM_ID,
  type: 'menu',
  name: 'Chilled zobo',
  quantity: 2,
  pack_reference: 'pack-0000',
  menu_group_id: null,
  price_per_quantity: 40000,
};

export const CART = {
  status: 'success',
  message: 'Active cart fetched successfully',
  code: 200,
  data: {
    id: ORDER_CART_ID,
    vendor_id: ORDER_VENDOR_ID,
    address_id: ORDER_ADDRESS_ID,
    class: 'delivery',
    type: 'single',
    currency: 'NGN',
    status: 'active',
    total_price: 80000,
    customer_vendor_note: null,
    customer_delivery_note: null,
    is_valid: true,
    cart_items: [{ ...CART_ITEM, discount_price: 40000 }],
    bag_information: {},
  },
};

export const CART_CREATED = {
  status: 'success',
  message: 'Cart created successfully',
  code: 200,
  data: {
    id: ORDER_CART_ID,
    vendor_id: ORDER_VENDOR_ID,
    address_id: ORDER_ADDRESS_ID,
    class: 'delivery',
    status: 'active',
    cart_items: [CART_ITEM],
    bag_information: {},
  },
};

export const CART_UPDATED = {
  status: 'success',
  message: 'Cart item(s) updated successfully',
  code: 200,
};

export const PAYMENT_OPTIONS = {
  status: 'success',
  data: [
    { type: 'wallet', pretty_name: 'Wallet', is_current_active: false },
    {
      type: 'card',
      id: ORDER_CARD_ID,
      pretty_name: 'visa debit card ending with 4242',
      is_current_active: false,
    },
  ],
};

// What Chowdeck returns, as a failed tool result, when the wallet can't pay.
export const WALLET_SHORT = {
  status: 'failed',
  code: 400,
  message: 'Insufficient funds in wallet',
  data: { shortfall: 180000, currency: 'NGN' },
};

// A card refusal. Unseen in production: its shape follows the wallet's.
export const CARD_REFUSED = {
  status: 'failed',
  code: 400,
  message: 'This card is locked. Unlock it with your bank or use another card.',
};

let checkouts = 0;

// A new checkout token each time, as Chowdeck issues one per prepare.
export const VOUCHER_CODE = 'LUNCH500';
export const VOUCHER_DISCOUNT = 50000;

export function preparedCheckout(args: Record<string, unknown>) {
  checkouts++;
  const card = args.payment_method === 'card';
  // Any voucher takes ₦500 off.
  const voucher = Array.isArray(args.promo_codes) && args.promo_codes.length > 0 ? VOUCHER_DISCOUNT : 0;

  return {
    status: 'success',
    message: 'Checkout ready for confirmation.',
    data: {
      checkout_id: `chk${checkouts}.${'A'.repeat(43)}`,
      expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
      quote: {
        currency: 'NGN',
        vendor_id: ORDER_VENDOR_ID,
        address_id: ORDER_ADDRESS_ID,
        class: 'delivery',
        containers: '[]',
        items: [
          {
            item_id: ORDER_ITEM_ID,
            type: 'menu',
            quantity: 2,
            pack_id: 1,
            menu_group_id: null,
            price_per_quantity: 40000,
            name: 'Chilled zobo',
          },
        ],
        summary: ' 2 portions of Chilled zobo.',
        amounts: {
          items: 80000,
          delivery: 90000,
          service: card ? 15000 : 10000,
          small_order: 0,
          containers: 0,
          bags: 0,
          safety: 0,
          tip: 0,
          promo_discount: 0,
          item_discount: 0,
          voucher,
          total: (card ? 185000 : 180000) - voucher,
        },
        fingerprint: String(checkouts).padStart(64, '0'),
      },
      payment: card
        ? {
            type: 'card',
            id: ORDER_CARD_ID,
            label: 'visa debit card ending with 4242',
            split_payment_with_wallet: false,
          }
        : { type: 'wallet', label: 'Wallet', split_payment_with_wallet: false },
    },
  };
}

export const CONFIRMED = {
  status: 'success',
  data: { order_id: CHOWDECK_ORDER_ID },
};

export const CHECKOUT_PAID = {
  status: 'success',
  data: { payment_status: 'paid' },
};

export const CHECKOUT_FAILED = {
  status: 'success',
  data: { payment_status: 'failed', message: 'Card declined by the issuer' },
};

export function orderStatus(status: string) {
  return {
    status: 'success',
    data: {
      id: CHOWDECK_ORDER_ID,
      status,
      estimated_delivery_time: '2026-12-18T13:24:00.000Z',
    },
  };
}

export const TIMELINE = {
  status: 'success',
  data: [
    { stage: 'Confirmed', description: 'The restaurant has your order', eta_minutes: null, timestamp: '2026-12-18T12:40:00.000Z' },
    { stage: 'Preparing', description: 'Your food is being made', eta_minutes: 15, timestamp: null },
  ],
};
