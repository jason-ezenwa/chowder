import { describe, expect, it } from 'vitest';
import {
  CART,
  PAYMENT_OPTIONS,
  preparedCheckout,
} from '../../../test/fixtures/chowdeck/orders';
import {
  parseCart,
  parseCheckout,
  parsePaymentOptions,
} from './chowdeck-order-shapes';

describe('parseCart', () => {
  it('reads the cart id and total', () => {
    expect(parseCart(CART)).toEqual({ id: 90210, total: 80000 });
  });

  it('finds no cart when the vendor has none active', () => {
    const empty = {
      status: 'success',
      message: 'No active cart found for this vendor',
      data: { cart_items: [], bag_information: {} },
    };

    expect(parseCart(empty)).toBeNull();
  });
});

describe('parsePaymentOptions', () => {
  it('lists the wallet and saved cards, all eligible until refused', () => {
    expect(parsePaymentOptions(PAYMENT_OPTIONS)).toEqual([
      { method: 'wallet', id: null, label: 'Wallet', eligible: true },
      { method: 'card', id: 31, label: 'visa debit card ending with 4242', eligible: true },
    ]);
  });

  it('skips a card without an id', () => {
    const result = { data: [{ type: 'card', pretty_name: 'card' }] };
    expect(parsePaymentOptions(result)).toEqual([]);
  });
});

describe('parseCheckout', () => {
  it('reads the token, the fingerprint inside the quote, the lines and the total', () => {
    const checkout = parseCheckout(preparedCheckout({ payment_method: 'card' }));

    expect(checkout).toMatchObject({
      checkoutId: expect.stringMatching(/^chk\d+\.A{43}$/),
      fingerprint: expect.stringMatching(/^\d{64}$/),
      lines: [{ name: 'Chilled zobo', quantity: 2, price: 80000 }],
      fees: [
        { label: 'Delivery fee', amount: 90000 },
        { label: 'Service fee', amount: 15000 },
      ],
      total: 185000,
      currency: 'NGN',
    });
  });

  it('shows discounts as negative amounts', () => {
    const prepared = preparedCheckout({ payment_method: 'wallet' });
    prepared.data.quote.amounts.promo_discount = 20000;

    expect(parseCheckout(prepared)?.fees).toContainEqual({ label: 'Promo', amount: -20000 });
  });

  it('reads nothing without a fingerprint', () => {
    const prepared = preparedCheckout({ payment_method: 'wallet' });
    const { fingerprint: _, ...quote } = prepared.data.quote;

    expect(parseCheckout({ ...prepared, data: { ...prepared.data, quote } })).toBeNull();
  });
});
