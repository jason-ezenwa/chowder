import { HttpStatus } from '@nestjs/common';
import type { ChowdeckErrorCode } from '@chowder/contracts';

export const CHOWDECK_ENVIRONMENTS = ['production', 'sandbox'] as const;

// What a stored grant can be; not-connected means there is no record.
export const STORED_CONNECTION_STATUSES = [
  'connected',
  'reconnect-required',
] as const;

// The MCP tools the server calls itself, outside the agent's allowlist.
export const CHOWDECK_TOOLS = {
  savedAddresses: 'get_saved_addresses',
  searchAddresses: 'search_addresses',
  resolveAddress: 'resolve_address',
  saveAddress: 'save_address',
  getCart: 'get_cart',
  paymentOptions: 'get_payment_options',
  prepareCheckout: 'prepare_checkout',
  confirmCheckout: 'confirm_checkout',
  checkoutStatus: 'get_checkout_status',
  orderStatus: 'get_order_status',
} as const;

// A Chowdeck grant lasts 30 days from consent; refreshing doesn't extend it.
export const GRANT_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

// How long a started sign-in can wait for Chowdeck's redirect back.
export const PENDING_SIGN_IN_TTL_MS = 10 * 60 * 1000;

// Each request to Chowdeck, discovery and tokens included. CHOWDECK_TIMEOUT_MS overrides it.
export const CHOWDECK_TIMEOUT_MS = 30_000;

// Placing an order takes Chowdeck longer, and giving up on it loses the order's id.
export const CONFIRM_CHECKOUT_TIMEOUT_MS = 60_000;

// Production until a sandbox account is provisioned; CHOWDECK_MCP_URL switches it.
export const DEFAULT_CHOWDECK_MCP_URL = 'https://api.chowdeck.com/mcp';
export const DEV_PUBLIC_URL = 'http://localhost:5173';

export const CHOWDECK_ERRORS: Record<
  ChowdeckErrorCode,
  { status: HttpStatus; message: string }
> = {
  'chowdeck-not-connected': {
    status: HttpStatus.CONFLICT,
    message: 'Connect Chowdeck first',
  },
  'chowdeck-reconnect-required': {
    status: HttpStatus.CONFLICT,
    message: 'Sign in to Chowdeck again',
  },
  'chowdeck-unavailable': {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    message: "Chowdeck isn't responding. Try again.",
  },
  'chowdeck-request-failed': {
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    message: "Chowdeck couldn't do that",
  },
};

export const ALGORITHM = 'aes-256-gcm';
export const KEY_BYTES = 32;
export const IV_BYTES = 12;
