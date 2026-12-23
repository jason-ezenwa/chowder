import type {
  ChowdeckErrorCode,
  MealPlanDay,
  ToolDisplayMetadata,
} from '@chowder/contracts';
import type { AllowedChowdeckTool } from './agent-tools.types';

const SEARCHING_RESTAURANTS: ToolDisplayMetadata = {
  icon: 'storefront',
  active: 'Searching restaurants',
  done: 'Searched restaurants',
  failed: "Couldn't search restaurants",
};

const READING_MENU: ToolDisplayMetadata = {
  icon: 'list',
  active: 'Reading the menu',
  done: 'Read the menu',
  failed: "Couldn't read the menu",
};

const RESTAURANTS_ONLY = {
  fixedArgs: { vendor_type: 'restaurant' },
  note: 'Chowder only searches restaurants, so vendor_type is always restaurant.',
};

const BUILDING_CART: ToolDisplayMetadata = {
  icon: 'basket',
  active: 'Building your cart',
  done: 'Built your cart',
  failed: "Couldn't build your cart",
};

// Option ids read in an earlier turn are often refused, and the chat still holds them.
const FRESH_IDS_NOTE =
  "Item and option ids change often. Read the restaurant's menu in this same reply before calling this, and copy every item, option and option group id from it, never from earlier messages, a summary or a past order.";

// A refused cart's `message`, in place of the shared one, which says to tell the user.
const CART_REFUSED_MESSAGE =
  "Chowdeck refused the cart; its reason, when it gave one, is in reason. If it refused an item or option, read the restaurant's menu again and try once more with its ids before telling the user. Otherwise fix the request, or tell the user.";

const CHECKING_ORDER: ToolDisplayMetadata = {
  icon: 'receipt',
  active: 'Checking your order',
  done: 'Checked your order',
  failed: "Couldn't check your order",
};

// The only Chowdeck tools the model gets: reads, vouchers held and the cart. Checkout goes
// through quote_order and place_order, so the model never holds a token or pays.
export const ALLOWED_CHOWDECK_TOOLS: Record<string, AllowedChowdeckTool> = {
  get_saved_addresses: {
    trim: 'addresses',
    note: 'Call this when no default delivery address is set, or when a search on the default address fails, then ask the user which of these the food should go to and use its id.',
    metadata: {
      icon: 'map-pin',
      active: 'Checking your addresses',
      done: 'Checked your addresses',
      failed: "Couldn't check your addresses",
    },
  },
  search_restaurants: {
    trim: 'restaurants',
    metadata: SEARCHING_RESTAURANTS,
  },
  search_vendors: {
    trim: 'restaurants',
    ...RESTAURANTS_ONLY,
    metadata: SEARCHING_RESTAURANTS,
  },
  search_products: {
    trim: 'products',
    ...RESTAURANTS_ONLY,
    metadata: {
      icon: 'storefront',
      active: 'Searching dishes',
      done: 'Searched dishes',
      failed: "Couldn't search dishes",
    },
  },
  get_restaurant_menu: {
    trim: 'menu',
    metadata: READING_MENU,
  },
  get_vendor_catalog: {
    trim: 'menu',
    metadata: READING_MENU,
  },
  create_cart: {
    trim: 'cart',
    note: FRESH_IDS_NOTE,
    refusedMessage: CART_REFUSED_MESSAGE,
    metadata: BUILDING_CART,
  },
  update_cart: {
    trim: 'cart',
    note: `${FRESH_IDS_NOTE} A quantity of 0 removes the item; to remove one, use its id from get_cart instead.`,
    refusedMessage: CART_REFUSED_MESSAGE,
    metadata: BUILDING_CART,
  },
  get_cart: {
    trim: 'cart',
    metadata: {
      icon: 'basket',
      active: 'Checking your cart',
      done: 'Checked your cart',
      failed: "Couldn't check your cart",
    },
  },
  get_voucher_balances: {
    trim: 'vouchers',
    note: "Use a returned code as quote_order's voucher_code. Chowder can't claim new vouchers.",
    metadata: {
      icon: 'receipt',
      active: 'Checking your vouchers',
      done: 'Checked your vouchers',
      failed: "Couldn't check your vouchers",
    },
  },
  get_order_status: { trim: 'order', metadata: CHECKING_ORDER },
  get_order_timeline: { trim: 'order', metadata: CHECKING_ORDER },
};

// Sent with a menu that came back without dishes, so the model doesn't take it
// for a restaurant that stopped selling them.
export const EMPTY_MENU_HINT =
  "No dishes came back. Treat this as a failed read, not as proof that a dish or option is gone. Search for the restaurant again to check its id, then read its whole menu, without a category. If that is empty too, tell the user the menu couldn't be read.";

// What a Chowdeck tool is described as while Chowdeck can't be reached.
export const OFFLINE_TOOL_DESCRIPTION =
  'A Chowdeck tool. It works only while Chowdeck is connected and responding.';

// Tool definitions are listed again after this long, or after a refresh.
export const TOOL_DEFINITIONS_TTL_MS = 10 * 60 * 1000;

// What a failed Chowdeck tool tells the model (`message`) and the chat (`note`).
// A refusal also carries Chowdeck's own `reason`.
export const CHOWDECK_TOOL_FAILURES: Record<
  ChowdeckErrorCode,
  { message: string; note: string }
> = {
  'chowdeck-not-connected': {
    message: "Chowdeck isn't connected. Show the connect card.",
    note: "Chowdeck isn't connected",
  },
  'chowdeck-request-failed': {
    message:
      "Chowdeck couldn't complete that step; its reason, when it gave one, is in reason. Tell the user, and fix the request or suggest trying again.",
    note: "Chowdeck couldn't do that",
  },
  'chowdeck-unavailable': {
    message:
      "Chowdeck isn't responding. Tell the user and suggest trying again in a moment.",
    note: "Chowdeck isn't responding",
  },
  'chowdeck-reconnect-required': {
    message: 'Chowdeck signed the user out. Show the reconnect card.',
    note: 'Chowdeck signed you out',
  },
};

export const DAY_NAMES: Record<MealPlanDay, string> = {
  mon: 'monday',
  tue: 'tuesday',
  wed: 'wednesday',
  thu: 'thursday',
  fri: 'friday',
  sat: 'saturday',
  sun: 'sunday',
};
