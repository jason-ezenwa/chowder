import type { PaymentOption } from '@chowder/contracts';
import { describe, expect, it } from 'vitest';
import {
  defaultPayment,
  isFinishedStatus,
  itemsList,
  linesSummary,
  needsRefresh,
  offeredPayment,
  quoteExpiry,
  statusLabel,
} from './orders.utils';

const WALLET: PaymentOption = {
  method: 'wallet',
  id: null,
  label: 'Chowdeck wallet',
  eligible: true,
};
const CARD: PaymentOption = {
  method: 'card',
  id: 7,
  label: 'Visa •••• 4242',
  eligible: true,
};
const OTHER_CARD: PaymentOption = { ...CARD, id: 8, label: 'Mastercard •••• 1111' };

describe('defaultPayment', () => {
  it('picks the wallet when it covers the order', () => {
    expect(defaultPayment([CARD, WALLET])).toEqual({
      method: 'wallet',
      id: null,
      label: 'Chowdeck wallet',
    });
  });

  it('falls back to the first eligible card', () => {
    expect(
      defaultPayment([{ ...WALLET, eligible: false }, CARD, OTHER_CARD]),
    ).toMatchObject({ method: 'card', id: 7 });
  });

  it('gives nothing when no option is eligible', () => {
    expect(defaultPayment([{ ...WALLET, eligible: false }])).toBeNull();
  });
});

describe('offeredPayment', () => {
  it('matches a card by id', () => {
    expect(offeredPayment([WALLET, CARD, OTHER_CARD], 'card', 8)).toMatchObject({ id: 8 });
  });

  it('refuses an option Chowdeck did not offer as eligible', () => {
    expect(offeredPayment([WALLET, CARD], 'card', 99)).toBeNull();
    expect(offeredPayment([{ ...WALLET, eligible: false }], 'wallet', null)).toBeNull();
  });
});

describe('quoteExpiry', () => {
  const now = new Date('2026-12-18T12:00:00Z');

  it("uses Chowdeck's expiry", () => {
    expect(quoteExpiry('2026-12-18T12:03:00Z', now).toISOString()).toBe(
      '2026-12-18T12:03:00.000Z',
    );
  });

  it('falls back to five minutes when the expiry is missing or unreadable', () => {
    expect(quoteExpiry(null, now).toISOString()).toBe('2026-12-18T12:05:00.000Z');
    expect(quoteExpiry('soon', now).toISOString()).toBe('2026-12-18T12:05:00.000Z');
  });
});

describe('isFinishedStatus', () => {
  it.each(['delivered', 'Cancelled', 'payment-failed', 'COMPLETED'])(
    'treats %s as finished',
    (status) => expect(isFinishedStatus(status)).toBe(true),
  );

  it.each(['placed', 'preparing', 'out_for_delivery'])(
    'treats %s as unfinished',
    (status) => expect(isFinishedStatus(status)).toBe(false),
  );
});

describe('needsRefresh', () => {
  const now = new Date('2026-12-18T12:00:00Z');

  it('refreshes an unfinished order placed within six hours', () => {
    expect(
      needsRefresh({ finished: false, placedAt: new Date('2026-12-18T06:30:00Z') }, now),
    ).toBe(true);
  });

  it('stops for a finished order, or one past six hours whatever its status', () => {
    expect(needsRefresh({ finished: true, placedAt: now }, now)).toBe(false);
    expect(
      needsRefresh({ finished: false, placedAt: new Date('2026-12-18T05:59:00Z') }, now),
    ).toBe(false);
  });
});

describe('labels', () => {
  it('sums up an order as its first line and how many more', () => {
    expect(
      linesSummary([
        { name: 'Jollof bowl', quantity: 2, price: 840000 },
        { name: 'Zobo', quantity: 1, price: 80000 },
        { name: 'Zobo', quantity: 1, price: 90000 },
      ]),
    ).toBe('Jollof bowl ×2 + 2 more');
    expect(linesSummary([{ name: 'Zobo', quantity: 1, price: 80000 }])).toBe('Zobo');
  });

  it('lists every item once with its total quantity, for a reorder', () => {
    expect(
      itemsList([
        { name: 'Original ChickWhizz', quantity: 1, price: 300000 },
        { name: 'Spicy ChickWhizz', quantity: 1, price: 50000 },
        { name: 'Original ChickWhizz', quantity: 1, price: 300000 },
        { name: 'Zobo', quantity: 2, price: 80000 },
      ]),
    ).toBe('Original ChickWhizz ×2, Spicy ChickWhizz, Zobo ×2');
  });

  it("reads Chowdeck's status as words", () => {
    expect(statusLabel('out_for_delivery')).toBe('Out for delivery');
  });

  it("says Chowdeck's success as delivered, and counts it finished", () => {
    expect(statusLabel('success')).toBe('Delivered');
    expect(isFinishedStatus('Success')).toBe(true);
    expect(isFinishedStatus('awaiting_pickup')).toBe(false);
  });
});
