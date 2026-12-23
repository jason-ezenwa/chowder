import { describe, expect, it } from 'vitest';
import {
  RAW_ADDRESS,
  SPIKE,
} from '../../../../../test/fixtures/chowdeck/agent-results';
import type { AgentDish, AgentRestaurant } from './agent-tools.types';
import { AGENT_TRIMS, toAgentAddress, toAgentHours } from './agent-trims';

type Restaurants = { restaurants: AgentRestaurant[] };
type Menu = { dishes: AgentDish[] };
type Products = { restaurants: (AgentRestaurant & { dishes: AgentDish[] })[] };

const size = (value: unknown) => JSON.stringify(value).length;

describe('restaurants trim', () => {
  const { restaurants } = AGENT_TRIMS.restaurants(
    SPIKE.searchRestaurants,
  ) as Restaurants;

  it('keeps only the named fields of a real search result', () => {
    expect(restaurants).toHaveLength(3);

    expect(restaurants[0]).toEqual({
      id: 174948,
      name: 'Rice & Co. -  Lekki',
      location: 'Lekki',
      tags: ['wings'],
      isOpen: true,
      openingTimeText: null,
      temporarilyUnavailable: false,
      // Chowdeck sends "Kitchen is full" even for an open kitchen.
      temporarilyUnavailableReason: null,
      hours: {
        mon: '11:00–23:55',
        tue: '11:00–23:55',
        wed: '11:00–23:55',
        thu: '11:00–23:55',
        fri: '11:00–23:55',
        sat: '11:00–23:55',
        sun: '12:00–23:55',
      },
      rating: { average: 4.58, count: 36 },
      delivery: { price: 230000, minMinutes: 13, maxMinutes: 23 },
      minimumOrder: 100000,
      currency: 'NGN',
    });
  });

  it('keeps a closed restaurant, with when it opens', () => {
    expect(restaurants[1]).toMatchObject({
      isOpen: false,
      openingTimeText: 'Opens tomorrow at 7:00am',
    });
  });
});

describe('toAgentHours', () => {
  it('reads numeric and closed days, and ignores default and capitalised keys', () => {
    expect(
      toAgentHours({
        default: { opening: '0000', closing: '2359' },
        monday: { opening: 900, closing: '1800', is_open: true },
        tuesday: { opening: '0000', closing: '0000', is_open: false },
        Wednesday: { opening: '0800', closing: '2000' },
      }),
    ).toEqual({ mon: '09:00–18:00', tue: 'closed' });
  });
});

describe('menu trim', () => {
  it('keeps the named fields of a real menu item, with its rank-1 photo', () => {
    const { dishes } = AGENT_TRIMS.menu(SPIKE.restaurantMenu) as Menu;

    expect(dishes).toHaveLength(6);

    expect(dishes[0]).toEqual({
      id: 5943241,
      name: 'Suya Rice',
      description: 'rice infused with smokey, spicy yaji and beef',
      price: 750000,
      priceDescription: 'per pack',
      inStock: true,
      category: 'RICE MEALS',
      image:
        'https://files.chowdeck.com/images/2026/2026-10-20/0rvb952NfH5L7Lises0ee.PNG',
      addOns: [],
    });

    // discount_price repeats the price when there's no discount.
    expect(dishes[0]).not.toHaveProperty('discountPrice');
  });

  it('keeps add-on groups from a real catalog', () => {
    const { dishes } = AGENT_TRIMS.menu(SPIKE.vendorCatalog) as Menu;

    expect(dishes[0].addOns[0]).toEqual({
      groupId: 3179366,
      name: 'Extra',
      min: 0,
      max: 3,
      items: [
        { id: 4504687, name: 'Fried Turkey', price: 4000, inStock: true },
        { id: 4504686, name: 'Fried Chicken', price: 2000, inStock: true },
        { id: 4504685, name: 'Extra Portion', price: 1000, inStock: true },
      ],
    });
  });

  it('cuts most of a real menu away', () => {
    const trimmed = AGENT_TRIMS.menu(SPIKE.restaurantMenu);

    expect(size(trimmed)).toBeLessThan(size(SPIKE.restaurantMenu) * 0.3);

    expect(JSON.stringify(trimmed)).not.toMatch(
      /cost_price|commission|mark_up|reference/,
    );
  });

  it('drops unpublished and inactive items, and a lower discount stays', () => {
    const { dishes } = AGENT_TRIMS.menu({
      status: 'success',
      data: [
        { id: 1, name: 'Hidden', price: 100, is_published: false },
        { id: 2, name: 'Off', price: 100, is_active: false },
        { id: 3, name: 'Deal', price: 500000, discount_price: 400000 },
      ],
    }) as Menu;

    expect(dishes.map(({ id }) => id)).toEqual([3]);
    expect(dishes[0].discountPrice).toBe(400000);
    expect(dishes[0]).not.toHaveProperty('image');
  });

  it('says how to get the next page, when there is one', () => {
    expect(
      AGENT_TRIMS.menu({
        data: [],
        meta: { has_more: true, next_cursor: 20 },
      }),
    ).toEqual({ dishes: [], nextCursor: 20 });

    expect(AGENT_TRIMS.menu(SPIKE.vendorCatalog)).not.toHaveProperty(
      'nextCursor',
    );
  });

  it('says to check the restaurant when no dishes came back, and only then', () => {
    expect(AGENT_TRIMS.menu({ status: 'success', data: [] })).toEqual({
      dishes: [],
      hint: expect.stringContaining('Search for the restaurant again'),
    });

    expect(AGENT_TRIMS.menu(SPIKE.restaurantMenu)).not.toHaveProperty('hint');

    // Past the last page of a catalogue.
    expect(
      AGENT_TRIMS.menu({ data: [], meta: { page: 3, has_more: false } }),
    ).toEqual({ dishes: [] });
  });
});

describe('products trim', () => {
  it('keeps restaurants with the products they matched, from a real search', () => {
    const { restaurants } = AGENT_TRIMS.products(
      SPIKE.searchProducts,
    ) as Products;

    expect(restaurants).toHaveLength(5);
    expect(restaurants[0].dishes.length).toBeGreaterThan(0);

    expect(restaurants[0].dishes[0]).toMatchObject({
      price: expect.any(Number),
      // search_products sends only the category's id.
      category: null,
    });

    expect(restaurants.at(-1)?.dishes).toEqual([]);
    expect(size(restaurants)).toBeLessThan(size(SPIKE.searchProducts) * 0.3);
  });
});

describe('addresses trim', () => {
  it('keeps only the named fields', () => {
    expect(
      AGENT_TRIMS.addresses({
        status: 'success',
        data: [{ ...RAW_ADDRESS, latitude: 6.4 }],
      }),
    ).toEqual({ addresses: [toAgentAddress(RAW_ADDRESS)] });

    expect(toAgentAddress(RAW_ADDRESS)).toEqual({
      id: 501,
      prettyName: '12 Admiralty Way, Lekki Phase 1',
      tag: 'Home',
      street: '12 Admiralty Way',
      houseNumber: 'Flat 4B',
      floor: '2',
      city: 'Lekki',
      state: 'Lagos',
      country: 'Nigeria',
    });
  });

  it('keeps nothing from an unexpected shape', () => {
    expect(AGENT_TRIMS.addresses({ secret: 'x' })).toEqual({ addresses: [] });
  });
});
