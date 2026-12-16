import {
  MCPClientError,
  MCPClientOAuthError,
  UnauthorizedError,
} from '@ai-sdk/mcp';
import type {
  ChowdeckConnectionStatus,
  ChowdeckErrorCode,
} from '@chowder/contracts';
import type { ChowdeckConnection } from './chowdeck-connection.schema';
import { chowdeckErrorCode } from './chowdeck-errors';
import { CHOWDECK_TIMEOUT_MS } from './chowdeck.constants';
import type { ChowdeckEnvironment } from './chowdeck.types';
import type { FetchFailures } from './mcp/chowdeck-fetch';

type FailureCode = Exclude<ChowdeckErrorCode, 'chowdeck-not-connected'>;

// Whether Chowdeck's answer is one that trying again may fix: a 429 or a 5xx.
// Network errors and timeouts are caught in trackedFetch.
export function isTransientStatus(status: number): boolean {
  return status === 429 || status >= 500;
}

// The OAuth error code the SDK raised, such as invalid_grant. Read from the
// class, never from the message, which Chowdeck may translate.
function oauthErrorCode(error: MCPClientOAuthError): string | undefined {
  return (error.constructor as { errorCode?: string }).errorCode;
}

// What a failed Chowdeck call means for the user. The SDK turns any failed
// refresh into UnauthorizedError, so `transient` tells a 5xx from a refusal.
export function chowdeckFailureCode(
  error: unknown,
  { transient, insufficientScope }: FetchFailures,
): FailureCode {
  const known = chowdeckErrorCode(error);
  if (known && known !== 'chowdeck-not-connected') return known;

  if (error instanceof UnauthorizedError) {
    return transient ? 'chowdeck-unavailable' : 'chowdeck-reconnect-required';
  }

  if (
    MCPClientOAuthError.isInstance(error) &&
    oauthErrorCode(error) === 'invalid_grant'
  ) {
    return 'chowdeck-reconnect-required';
  }

  if (MCPClientError.isInstance(error)) {
    const { statusCode, code } = error;

    // A 401 after a refresh, or a grant missing a scope. Any other 403 is
    // an edge in front of Chowdeck, and the grant is kept.
    if (statusCode === 401 || (statusCode === 403 && insufficientScope)) {
      return 'chowdeck-reconnect-required';
    }

    // A JSON-RPC error is Chowdeck answering and refusing the request.
    if (
      typeof code === 'number' &&
      (statusCode === undefined || !isTransientStatus(statusCode))
    ) {
      return 'chowdeck-request-failed';
    }
  }

  return 'chowdeck-unavailable';
}

// A refused code exchange (an expired or used code) is a failed request;
// anything that may pass on a retry is unavailable.
export function codeExchangeFailureCode(
  error: unknown,
  { transient }: { transient: boolean },
): FailureCode {
  if (!transient && MCPClientOAuthError.isInstance(error)) {
    return 'chowdeck-request-failed';
  }

  return 'chowdeck-unavailable';
}

export function connectionStatus(
  connection: Pick<
    ChowdeckConnection,
    'environment' | 'status' | 'grantExpiresAt'
  > | null,
  environment: ChowdeckEnvironment,
  now: Date,
): ChowdeckConnectionStatus {
  if (!connection || connection.environment !== environment) {
    return 'not-connected';
  }

  if (
    connection.status === 'reconnect-required' ||
    now.getTime() >= connection.grantExpiresAt.getTime()
  ) {
    return 'reconnect-required';
  }

  return 'connected';
}

// The sandbox lives on its own host; everything else is production.
export function chowdeckEnvironment(mcpUrl: string): ChowdeckEnvironment {
  return new URL(mcpUrl).hostname.includes('sandbox')
    ? 'sandbox'
    : 'production';
}

// CHOWDECK_TIMEOUT_MS when it's a positive whole number, else the default.
export function timeoutSetting(value: string | undefined): number {
  const timeoutMs = Number(value);

  return Number.isInteger(timeoutMs) && timeoutMs > 0
    ? timeoutMs
    : CHOWDECK_TIMEOUT_MS;
}
