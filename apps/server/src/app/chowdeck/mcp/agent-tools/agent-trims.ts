import {
  isChowdeckImage,
  MEAL_PLAN_DAYS,
  type MealPlanDay,
} from '@chowder/contracts';
import {
  isRecord,
  records,
  toBool,
  toNumber,
  toText,
} from '../../raw-values';
import { DAY_NAMES, EMPTY_MENU_HINT } from './agent-tools.constants';
import type {
  AgentAddOnGroup,
  AgentAddress,
  AgentDish,
  AgentRestaurant,
  AgentTrim,
} from './agent-tools.types';
import type { Raw } from '../../raw-values';

// Keep-list trims, checked against the production spike: each builds a new
// object from named fields, so fields Chowdeck adds later stay out.

// Every response is `{ status, data, meta? }`.
function dataList(result: unknown): Raw[] {
  return isRecord(result) ? records(result.data) : [];
}

// "1100" or 900 as "11:00" / "09:00".
function clockTime(value: unknown): string | null {
  const digits =
    typeof value === 'number' ? String(value) : (toText(value) ?? '');

  if (!/^\d{3,4}$/.test(digits)) return null;

  const padded = digits.padStart(4, '0');
  return `${padded.slice(0, 2)}:${padded.slice(2)}`;
}

function openingWindow(value: unknown): string | null {
  if (!isRecord(value)) return null;
  if (value.is_open === false) return 'closed';

  const opens = clockTime(value.opening);
  const closes = clockTime(value.closing);
  return opens && closes ? `${opens}–${closes}` : null;
}

// available_hours repeats days under capitalised keys and adds a `default`;
// only the lowercase days are read.
export function toAgentHours(
  value: unknown,
): Partial<Record<MealPlanDay, string>> {
  const hours: Partial<Record<MealPlanDay, string>> = {};
  if (!isRecord(value)) return hours;

  for (const day of MEAL_PLAN_DAYS) {
    const opening = openingWindow(value[DAY_NAMES[day]]);
    if (opening) hours[day] = opening;
  }

  return hours;
}

function tags(value: unknown): string[] {
  return Array.isArray(value)
    ? value.flatMap((tag) => {
        const name = toText(tag);
        return name ? [name] : [];
      })
    : [];
}

export function toAgentRestaurant(raw: Raw): AgentRestaurant {
  const unavailable = toBool(raw.is_temporarily_unavailable);

  return {
    id: toNumber(raw.id),
    name: toText(raw.name),
    location: toText(raw.location),
    tags: tags(raw.tag),
    isOpen: toBool(raw.is_open),
    openingTimeText: toText(raw.opening_time_text),
    temporarilyUnavailable: unavailable,
    // Chowdeck always sends a tag, even for an available kitchen.
    temporarilyUnavailableReason: unavailable
      ? toText(raw.temporarily_unavailable_tag)
      : null,
    hours: toAgentHours(raw.available_hours),
    rating: {
      average: toNumber(raw.average_rating),
      count: toNumber(raw.number_of_rating),
    },
    delivery: {
      price: toNumber(raw.delivery_price),
      minMinutes: toNumber(raw.minimum_delivery_time),
      maxMinutes: toNumber(raw.maximum_delivery_time),
    },
    minimumOrder: toNumber(raw.minimum_order_amount),
    currency: toText(raw.currency),
  };
}

// Rank 1 is the main photo; the others are rank 0.
function mainImage(value: unknown): string | null {
  const images = records(value);
  const main = images.find((image) => image.rank === 1) ?? images[0];

  const path = main ? toText(main.path) : null;
  // Only Chowdeck's file host, which is all the app will load.
  return isChowdeckImage(path) ? path : null;
}

function toAgentAddOnGroup(raw: Raw): AgentAddOnGroup {
  return {
    groupId: toNumber(raw.id),
    name: toText(raw.name),
    min: toNumber(raw.minimum_selection),
    max: toNumber(raw.maximum_selection),
    items: records(raw.items)
      .filter((item) => item.is_active !== false)
      .map((item) => ({
        id: toNumber(item.id),
        name: toText(item.name),
        price: toNumber(item.price),
        inStock: toBool(item.in_stock),
      })),
  };
}

// Unpublished or switched-off items and add-on groups never reach the model.
function isListed(raw: Raw): boolean {
  return raw.is_published !== false && raw.is_active !== false;
}

export function toAgentDish(raw: Raw): AgentDish {
  const price = toNumber(raw.price);
  const discountPrice = toNumber(raw.discount_price);
  const image = mainImage(raw.images);

  return {
    id: toNumber(raw.id),
    name: toText(raw.name),
    description: toText(raw.description),
    price,
    // Chowdeck repeats the price here when there's no discount.
    ...(discountPrice !== null && price !== null && discountPrice < price
      ? { discountPrice }
      : {}),
    priceDescription: toText(raw.price_description),
    inStock: toBool(raw.in_stock),
    // search_products sends only the category's id.
    category: isRecord(raw.category) ? toText(raw.category.name) : null,
    // Left out when there's none, so the model never copies a null.
    ...(image ? { image } : {}),
    addOns: records(raw.modifiers).filter(isListed).map(toAgentAddOnGroup),
  };
}

export function toAgentAddress(raw: Raw): AgentAddress {
  return {
    id: toNumber(raw.id),
    prettyName: toText(raw.pretty_name),
    tag: toText(raw.tag),
    street: toText(raw.street),
    houseNumber: toText(raw.house_number),
    floor: toText(raw.floor),
    city: toText(raw.city),
    state: toText(raw.state),
    country: toText(raw.country),
  };
}

function listedDishes(items: Raw[]): AgentDish[] {
  return items.filter(isListed).map(toAgentDish);
}

// Paged results say how to ask for the next page.
function nextPage(result: unknown): { nextCursor?: unknown } {
  const meta = isRecord(result) && isRecord(result.meta) ? result.meta : null;

  return meta?.has_more === true && meta.next_cursor != null
    ? { nextCursor: meta.next_cursor }
    : {};
}

// A page past the last one is empty too, which says nothing about the menu.
function isFirstPage(result: unknown): boolean {
  const meta = isRecord(result) && isRecord(result.meta) ? result.meta : null;
  return (toNumber(meta?.page) ?? 1) <= 1;
}

// The trim for each allowlisted tool's structured result.
export function toAgentAddresses(result: unknown): AgentAddress[] {
  return dataList(result).map(toAgentAddress);
}

// Keys that never help the model with a cart or an order: pictures, links
// and slugs.
const NOISE_KEY = /image|logo|cover|banner|thumbnail|slug|url|avatar/i;

// The result without noise keys, nulls or empty lists, for shapes not yet
// pinned down to a keep-list (cart, order and voucher tools).
function compact(value: unknown, depth = 0): unknown {
  if (depth > 6) return undefined;

  if (Array.isArray(value)) {
    const items = value
      .map((item) => compact(item, depth + 1))
      .filter((item) => item !== undefined);
    return items.length > 0 ? items : undefined;
  }

  if (!isRecord(value)) return value ?? undefined;

  const kept = Object.entries(value).flatMap(([key, field]) => {
    if (NOISE_KEY.test(key)) return [];
    const trimmed = compact(field, depth + 1);
    return trimmed === undefined ? [] : [[key, trimmed] as const];
  });

  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}

export const AGENT_TRIMS: Record<AgentTrim, (result: unknown) => unknown> = {
  cart: (result) => compact(isRecord(result) ? result.data : result) ?? {},
  order: (result) => compact(isRecord(result) ? result.data : result) ?? {},
  vouchers: (result) => compact(isRecord(result) ? result.data : result) ?? {},
  restaurants: (result) => ({
    restaurants: dataList(result).map(toAgentRestaurant),
  }),
  menu: (result) => {
    const dishes = listedDishes(dataList(result));
    const next = nextPage(result);
    const isEmpty =
      dishes.length === 0 && next.nextCursor === undefined && isFirstPage(result);

    return { dishes, ...next, ...(isEmpty ? { hint: EMPTY_MENU_HINT } : {}) };
  },
  // Restaurants with the matching products they sell, often none: most
  // matches are on the restaurant's name.
  products: (result) => ({
    restaurants: dataList(result).map((vendor) => ({
      ...toAgentRestaurant(vendor),
      dishes: listedDishes(records(vendor.products)),
    })),
    ...nextPage(result),
  }),
  addresses: (result) => ({
    addresses: toAgentAddresses(result),
  }),
};
