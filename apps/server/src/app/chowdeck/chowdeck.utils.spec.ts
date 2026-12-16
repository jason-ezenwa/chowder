import {
  MCPClientError,
  MCPClientOAuthError,
  UnauthorizedError,
} from '@ai-sdk/mcp';
import { describe, expect, it } from 'vitest';
import { chowdeckError } from './chowdeck-errors';
import {
  chowdeckEnvironment,
  chowdeckFailureCode,
  codeExchangeFailureCode,
  connectionStatus,
  timeoutSetting,
} from './chowdeck.utils';

const settled = { transient: false, insufficientScope: false };
const transient = { transient: true, insufficientScope: false };
const missingScope = { transient: false, insufficientScope: true };

describe('chowdeckFailureCode', () => {
  it('asks for a new sign-in when Chowdeck refuses the grant', () => {
    expect(chowdeckFailureCode(new UnauthorizedError(), settled)).toBe(
      'chowdeck-reconnect-required',
    );

    expect(
      chowdeckFailureCode(
        new MCPClientError({ message: 'x', statusCode: 403 }),
        missingScope,
      ),
    ).toBe('chowdeck-reconnect-required');

    expect(
      chowdeckFailureCode(
        new MCPClientError({ message: 'x', statusCode: 401 }),
        settled,
      ),
    ).toBe('chowdeck-reconnect-required');
  });

  it('keeps the grant on a 403 that names no missing scope', () => {
    expect(
      chowdeckFailureCode(
        new MCPClientError({ message: 'x', statusCode: 403 }),
        settled,
      ),
    ).toBe('chowdeck-unavailable');
  });

  it('keeps the grant when the sign-in failed on a network error or 5xx', () => {
    expect(chowdeckFailureCode(new UnauthorizedError(), transient)).toBe(
      'chowdeck-unavailable',
    );
  });

  it('treats 429, 5xx, timeouts and network errors as unavailable', () => {
    for (const statusCode of [429, 500, 503]) {
      expect(
        chowdeckFailureCode(
          new MCPClientError({ message: 'x', statusCode }),
          transient,
        ),
      ).toBe('chowdeck-unavailable');
    }

    expect(chowdeckFailureCode(new TypeError('fetch failed'), transient)).toBe(
      'chowdeck-unavailable',
    );

    expect(
      chowdeckFailureCode(
        new DOMException('timed out', 'TimeoutError'),
        transient,
      ),
    ).toBe('chowdeck-unavailable');
  });

  it('treats a JSON-RPC refusal as a failed request', () => {
    expect(
      chowdeckFailureCode(
        new MCPClientError({ message: 'Invalid params', code: -32602 }),
        settled,
      ),
    ).toBe('chowdeck-request-failed');
  });

  it('passes on a code already decided', () => {
    expect(
      chowdeckFailureCode(chowdeckError('chowdeck-request-failed'), settled),
    ).toBe('chowdeck-request-failed');
  });
});

describe('codeExchangeFailureCode', () => {
  it('is a failed request when Chowdeck refuses the code, unavailable otherwise', () => {
    const refused = new MCPClientOAuthError({ message: 'expired code' });

    expect(codeExchangeFailureCode(refused, settled)).toBe(
      'chowdeck-request-failed',
    );

    expect(codeExchangeFailureCode(refused, transient)).toBe(
      'chowdeck-unavailable',
    );

    expect(
      codeExchangeFailureCode(new TypeError('fetch failed'), transient),
    ).toBe('chowdeck-unavailable');
  });
});

describe('connectionStatus', () => {
  const now = new Date('2026-12-16T12:00:00Z');

  const connection = {
    environment: 'production' as const,
    status: 'connected' as const,
    grantExpiresAt: new Date('2027-01-10T12:00:00Z'),
  };

  it('is connected within the grant', () => {
    expect(connectionStatus(connection, 'production', now)).toBe('connected');
  });

  it('needs reconnecting after day 30 or a refused refresh', () => {
    expect(
      connectionStatus(
        { ...connection, grantExpiresAt: now },
        'production',
        now,
      ),
    ).toBe('reconnect-required');

    expect(
      connectionStatus(
        { ...connection, status: 'reconnect-required' },
        'production',
        now,
      ),
    ).toBe('reconnect-required');
  });

  it('is not connected with no record, or a record from the other environment', () => {
    expect(connectionStatus(null, 'production', now)).toBe('not-connected');
    expect(connectionStatus(connection, 'sandbox', now)).toBe('not-connected');
  });
});

describe('chowdeckEnvironment', () => {
  it('reads the environment from the MCP URL', () => {
    expect(chowdeckEnvironment('https://api.chowdeck.com/mcp')).toBe(
      'production',
    );

    expect(chowdeckEnvironment('https://sandbox.api.chowdeck.com/mcp')).toBe(
      'sandbox',
    );
  });
});

describe('timeoutSetting', () => {
  it('takes a positive whole number of milliseconds', () => {
    expect(timeoutSetting('2500')).toBe(2500);
  });

  it('falls back to the default for a missing, blank or invalid value', () => {
    for (const value of [undefined, '', '0', '-5', 'soon', '1.5']) {
      expect(timeoutSetting(value)).toBe(15_000);
    }
  });
});
