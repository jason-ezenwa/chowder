import { createHash, randomUUID } from 'node:crypto';
import { delay, http, HttpResponse, type HttpHandler } from 'msw';
import { SPIKE } from '../fixtures/chowdeck/agent-results';
import {
  CART,
  CART_CREATED,
  CART_UPDATED,
  CHECKOUT_PAID,
  CONFIRMED,
  orderStatus,
  PAYMENT_OPTIONS,
  preparedCheckout,
  TIMELINE,
} from '../fixtures/chowdeck/orders';

export const CHOWDECK_ORIGIN = 'https://mcp.chowdeck.test';
export const CHOWDECK_MCP_URL = `${CHOWDECK_ORIGIN}/mcp`;
const TOKEN_URL = `${CHOWDECK_ORIGIN}/oauth/token`;
const PRM_URL = `${CHOWDECK_ORIGIN}/.well-known/oauth-protected-resource/mcp`;

// What production advertised in the spike: no identity scope.
export const CHOWDECK_SCOPES = [
  'addresses:read',
  'addresses:write',
  'catalog:read',
  'cart:write',
  'checkout:write',
  'orders:read',
];

export type ToolResult = {
  content: { type: 'text'; text: string }[];
  structuredContent?: unknown;
  isError?: boolean;
};

// A failed tool result as Chowdeck's docs describe it: status "failed" and
// isError. Its other fields are undocumented, and the app never reads them.
export const FAILED_TOOL_RESULT: ToolResult = {
  isError: true,
  content: [
    {
      type: 'text',
      text: JSON.stringify({ status: 'failed', message: 'Address not found' }),
    },
  ],
};

export const SAVED_ADDRESSES = [
  {
    id: 501,
    pretty_name: '12 Admiralty Way, Lekki Phase 1',
    tag: 'Home',
    street: '12 Admiralty Way',
    house_number: 'Flat 4B',
    floor: '2',
    city: 'Lekki',
    state: 'Lagos',
    country: 'Nigeria',
  },
  {
    id: 502,
    pretty_name: '3 Alfred Rewane Road, Ikoyi',
    tag: 'Work',
    street: '3 Alfred Rewane Road',
    house_number: null,
    floor: null,
    city: 'Ikoyi',
    state: 'Lagos',
    country: 'Nigeria',
  },
];

// A refusal as Chowdeck sends one: isError, with its failed result as text.
export function refused(value: unknown): ToolResult {
  return { isError: true, content: [{ type: 'text', text: JSON.stringify(value) }] };
}

export function json(value: unknown): ToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(value) }],
    structuredContent: value,
  };
}

// A promise answers late, as a slow Chowdeck does.
type ToolHandler = (args: Record<string, unknown>) => ToolResult | Promise<ToolResult>;

type IssuedCode = { challenge: string; clientId: string; redirectUri: string };

// How a request to Chowdeck should fail, if at all.
export type Failure =
  { status: number; wwwAuthenticate?: string } | 'network' | 'hang';

// Chowdeck's OAuth server (PKCE, rotating refresh tokens) and MCP endpoint
// (JSON-RPC over Streamable HTTP), on one origin like the sandbox.
export class FakeChowdeck {
  // Every request that reached Chowdeck.
  readonly requests: { method: string; url: string }[] = [];
  readonly toolCalls: { name: string; args: Record<string, unknown> }[] = [];
  // The latest refresh token issued, which is the only one that still works.
  latestRefreshToken: string | null = null;
  lastAuthorizationUrl: URL | null = null;

  tools: Record<string, ToolHandler> = {};
  refuseCodes = false;
  refuseRefresh = false;
  tokenFailure: Failure | null = null;
  mcpFailure: Failure | null = null;
  // Holds the first two refreshes until both arrive. The first wins; the
  // loser is refused only once the winner's new token has been used.
  raceRefreshes = false;
  refusedRefreshes = 0;

  private readonly codes = new Map<string, IssuedCode>();
  private readonly accessTokens = new Set<string>();
  private readonly refreshTokens = new Set<string>();

  private releaseWinner: (() => void) | null = null;
  private winnerTokenUsed: (() => void) | null = null;
  private lastAccessToken: string | null = null;

  readonly handlers: HttpHandler[] = [
    http.all(`${CHOWDECK_ORIGIN}/*`, ({ request }) => {
      this.requests.push({ method: request.method, url: request.url });
      // Falls through to the handlers below.
      return undefined;
    }),
    http.get(PRM_URL, () =>
      HttpResponse.json({
        resource: CHOWDECK_MCP_URL,
        authorization_servers: [CHOWDECK_ORIGIN],
        scopes_supported: CHOWDECK_SCOPES,
        bearer_methods_supported: ['header'],
      }),
    ),
    http.get(`${CHOWDECK_ORIGIN}/.well-known/oauth-authorization-server`, () =>
      HttpResponse.json({
        issuer: CHOWDECK_ORIGIN,
        authorization_endpoint: `${CHOWDECK_ORIGIN}/oauth/authorize`,
        token_endpoint: TOKEN_URL,
        response_types_supported: ['code'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        code_challenge_methods_supported: ['S256'],
        token_endpoint_auth_methods_supported: ['none'],
        client_id_metadata_document_supported: true,
        scopes_supported: CHOWDECK_SCOPES,
      }),
    ),
    http.post(TOKEN_URL, async ({ request }) => {
      const failed = await this.fail(this.tokenFailure);
      if (failed) return failed;

      const params = new URLSearchParams(await request.text());

      return this.raceRefreshes && params.get('grant_type') === 'refresh_token'
        ? this.raceRefresh(params)
        : this.token(params);
    }),
    http.post(CHOWDECK_MCP_URL, async ({ request }) => {
      const failed = await this.fail(this.mcpFailure);
      if (failed) return failed;

      const token = request.headers
        .get('authorization')
        ?.replace(/^Bearer /, '');

      if (!token || !this.accessTokens.has(token)) {
        return HttpResponse.json(
          {
            error: 'invalid_token',
            error_description: 'Reconnect your Chowdeck account to continue.',
          },
          {
            status: 401,
            headers: {
              'WWW-Authenticate': `Bearer resource_metadata="${PRM_URL}"`,
            },
          },
        );
      }

      if (this.winnerTokenUsed && token === this.lastAccessToken) {
        this.winnerTokenUsed();
        this.winnerTokenUsed = null;
      }

      return this.rpc(
        (await request.json()) as {
          id?: number;
          method: string;
          params?: Record<string, unknown>;
        },
      );
    }),
    // No server-sent event stream.
    http.get(CHOWDECK_MCP_URL, () => new HttpResponse(null, { status: 405 })),
    http.delete(
      CHOWDECK_MCP_URL,
      () => new HttpResponse(null, { status: 200 }),
    ),
  ];

  constructor() {
    this.reset();
  }

  // The user signs in on Chowdeck and approves: Chowdeck redirects back with a code.
  approve(authorizationUrl: string): { code: string; state: string } {
    const url = new URL(authorizationUrl);
    this.lastAuthorizationUrl = url;

    const code = `code-${randomUUID()}`;

    this.codes.set(code, {
      challenge: url.searchParams.get('code_challenge') ?? '',
      clientId: url.searchParams.get('client_id') ?? '',
      redirectUri: url.searchParams.get('redirect_uri') ?? '',
    });

    return { code, state: url.searchParams.get('state') ?? '' };
  }

  // Every access token stops working, as an hour after issue.
  expireAccessTokens(): void {
    this.accessTokens.clear();
  }

  reset(): void {
    this.requests.length = 0;
    this.toolCalls.length = 0;
    this.codes.clear();
    this.accessTokens.clear();
    this.refreshTokens.clear();
    this.latestRefreshToken = null;
    this.lastAuthorizationUrl = null;
    this.refuseCodes = false;
    this.refuseRefresh = false;
    this.tokenFailure = null;
    this.mcpFailure = null;
    this.raceRefreshes = false;
    this.refusedRefreshes = 0;
    this.releaseWinner = null;
    this.winnerTokenUsed = null;
    this.lastAccessToken = null;

    this.tools = {
      get_saved_addresses: () =>
        json({ status: 'success', data: SAVED_ADDRESSES }),
      search_addresses: () =>
        json({
          predictions: [
            {
              place_id: 'place-1',
              description: '12 Admiralty Way, Lekki Phase 1, Lagos',
            },
          ],
        }),
      resolve_address: () =>
        json({
          address: {
            street: '12 Admiralty Way',
            pretty_name: '12 Admiralty Way, Lekki Phase 1',
            city: 'Lekki',
            state: 'Lagos',
            country: 'Nigeria',
            latitude: 6.4474,
            longitude: 3.4723,
          },
        }),
      save_address: (args) =>
        json({ address: { id: 503, ...args, confirmed: undefined } }),
      search_restaurants: () => json(SPIKE.searchRestaurants),
      search_vendors: () => json(SPIKE.searchRestaurants),
      search_products: () => json(SPIKE.searchProducts),
      get_restaurant_menu: () => json(SPIKE.restaurantMenu),
      get_vendor_catalog: () => json(SPIKE.vendorCatalog),
      create_cart: () => json(CART_CREATED),
      update_cart: () => json(CART_UPDATED),
      get_cart: () => json(CART),
      get_payment_options: () => json(PAYMENT_OPTIONS),
      prepare_checkout: (args) => json(preparedCheckout(args)),
      confirm_checkout: () => json(CONFIRMED),
      get_checkout_status: () => json(CHECKOUT_PAID),
      get_order_status: () => json(orderStatus('preparing')),
      get_order_timeline: () => json(TIMELINE),
      // Never offered to the model.
      add_to_cart: () => json({ status: 'success' }),
    };
  }

  private async fail(failure: Failure | null): Promise<Response | null> {
    if (!failure) return null;
    if (failure === 'network') return HttpResponse.error();

    if (failure === 'hang') {
      await delay('infinite');
      return null;
    }

    return HttpResponse.json(
      { error: 'server_error' },
      {
        status: failure.status,
        headers: failure.wwwAuthenticate
          ? { 'WWW-Authenticate': failure.wwwAuthenticate }
          : undefined,
      },
    );
  }

  private async raceRefresh(params: URLSearchParams): Promise<Response> {
    if (!this.releaseWinner) {
      await new Promise<void>((resolve) => {
        this.releaseWinner = resolve;
      });

      return this.token(params);
    }

    const winnerTokenUsed = new Promise<void>((resolve) => {
      this.winnerTokenUsed = resolve;
    });

    // Only these two race; the loser's retry refreshes as usual.
    this.raceRefreshes = false;
    this.releaseWinner();
    await winnerTokenUsed;

    return this.token(params);
  }

  private token(params: URLSearchParams): Response {
    if (params.get('grant_type') === 'authorization_code') {
      const code = params.get('code') ?? '';
      const issued = this.codes.get(code);
      this.codes.delete(code);

      const verifier = params.get('code_verifier') ?? '';

      const challenge = createHash('sha256')
        .update(verifier)
        .digest('base64url');

      if (
        this.refuseCodes ||
        !issued ||
        issued.challenge !== challenge ||
        issued.clientId !== params.get('client_id') ||
        issued.redirectUri !== params.get('redirect_uri')
      ) {
        return this.invalidGrant();
      }

      return this.issueTokens();
    }

    const refreshToken = params.get('refresh_token') ?? '';

    // Rotation: a refresh token works once.
    if (this.refuseRefresh || !this.refreshTokens.delete(refreshToken)) {
      this.refusedRefreshes += 1;
      return this.invalidGrant();
    }

    return this.issueTokens();
  }

  private issueTokens(): Response {
    const accessToken = `access-${randomUUID()}`;
    const refreshToken = `refresh-${randomUUID()}`;
    this.accessTokens.add(accessToken);
    this.lastAccessToken = accessToken;
    this.refreshTokens.add(refreshToken);
    this.latestRefreshToken = refreshToken;

    return HttpResponse.json({
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: 3600,
      scope: CHOWDECK_SCOPES.join(' '),
    });
  }

  private invalidGrant(): Response {
    return HttpResponse.json(
      {
        error: 'invalid_grant',
        error_description: 'The grant is no longer valid.',
      },
      { status: 400 },
    );
  }

  private async rpc(message: {
    id?: number;
    method: string;
    params?: Record<string, unknown>;
  }): Promise<Response> {
    if (message.id === undefined)
      return new HttpResponse(null, { status: 202 });

    const reply = (result: unknown) =>
      HttpResponse.json({ jsonrpc: '2.0', id: message.id, result });

    switch (message.method) {
      case 'initialize':
        return reply({
          protocolVersion:
            (message.params?.protocolVersion as string) ?? '2025-06-18',
          capabilities: { tools: {} },
          serverInfo: { name: 'chowdeck', version: '1.0.0' },
        });
      case 'tools/list':
        return reply({
          // Production's definitions, for every tool this fake answers.
          tools: SPIKE.tools.tools.filter(({ name }) => name in this.tools),
        });
      case 'tools/call': {
        const name = message.params?.name as string;

        const args = (message.params?.arguments ?? {}) as Record<
          string,
          unknown
        >;

        this.toolCalls.push({ name, args });

        const handler = this.tools[name];

        return handler
          ? reply(await handler(args))
          : HttpResponse.json({
              jsonrpc: '2.0',
              id: message.id,
              error: { code: -32602, message: `Unknown tool: ${name}` },
            });
      }
      default:
        return HttpResponse.json({
          jsonrpc: '2.0',
          id: message.id,
          error: { code: -32601, message: 'Method not found' },
        });
    }
  }
}

export const fakeChowdeck = new FakeChowdeck();
