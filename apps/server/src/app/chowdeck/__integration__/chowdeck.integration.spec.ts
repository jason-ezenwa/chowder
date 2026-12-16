import { INestApplication } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import {
  CHOWDECK_SCOPES,
  FAILED_TOOL_RESULT,
  fakeChowdeck,
} from '../../../../test/integration/fake-chowdeck';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';
import { decryptJson } from '../token-cipher';

const TOKEN_KEY = Buffer.from(process.env.CHOWDECK_TOKEN_KEY ?? '', 'base64');
const CLIENT_ID = 'https://chowder.app.test/oauth/client-metadata.json';
const REDIRECT_URI = 'https://chowder.app.test/connect/chowdeck/callback';

describe('Chowdeck (integration)', () => {
  let app: INestApplication;
  let cookie: string[];
  let userId: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    ({ cookie, userId } = await signUp(app));

    await send('post', '/api/profiles', {
      diets: [],
      leaveOut: [],
      usualSpend: 'any',
    }).expect(201);
  });

  function send(
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    body?: object,
  ) {
    const req = request(app.getHttpServer())
      [method](path)
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie);

    return body ? req.send(body) : req;
  }

  const connections = () =>
    getTestDatabase().collection('chowdeck-connections');

  const pendingSignIns = () =>
    getTestDatabase().collection('chowdeck-oauth-states');

  const connectionOf = () =>
    connections().findOne({ user: new Types.ObjectId(userId) });

  async function storedRefreshToken(): Promise<string | undefined> {
    const connection = await connectionOf();

    return connection?.tokens
      ? decryptJson<{ refresh_token?: string }>(TOKEN_KEY, connection.tokens)
          .refresh_token
      : undefined;
  }

  async function startSignIn(returnTo = '/chat') {
    const response = await send('post', '/api/chowdeck/connect', {
      returnTo,
    }).expect(200);

    return fakeChowdeck.approve(response.body.authorizationUrl);
  }

  // The whole sign-in, as the web app drives it.
  async function connect() {
    const { code, state } = await startSignIn();
    await send('post', '/api/chowdeck/callback', { code, state }).expect(200);
  }

  describe('connecting', () => {
    it('signs in through the SDK, with our CIMD client id and every advertised scope', async () => {
      const started = await send('post', '/api/chowdeck/connect', {
        returnTo: '/onboarding/connect',
      }).expect(200);

      const authorizationUrl = new URL(started.body.authorizationUrl);

      expect(authorizationUrl.origin + authorizationUrl.pathname).toBe(
        'https://mcp.chowdeck.test/oauth/authorize',
      );

      expect(Object.fromEntries(authorizationUrl.searchParams)).toMatchObject({
        client_id: CLIENT_ID,
        redirect_uri: REDIRECT_URI,
        response_type: 'code',
        code_challenge_method: 'S256',
        resource: 'https://mcp.chowdeck.test/mcp',
        scope: CHOWDECK_SCOPES.join(' '),
      });

      const { code, state } = fakeChowdeck.approve(
        started.body.authorizationUrl,
      );

      const finished = await send('post', '/api/chowdeck/callback', {
        code,
        state,
      }).expect(200);

      expect(finished.body).toEqual({ returnTo: '/onboarding/connect' });

      const connection = await send('get', '/api/chowdeck/connection').expect(
        200,
      );

      expect(connection.body).toMatchObject({
        status: 'connected',
        defaultAddress: null,
      });

      // Encrypted at rest, and the sign-in can't be used again.
      const stored = await connectionOf();

      expect(JSON.stringify(stored)).not.toContain(
        fakeChowdeck.latestRefreshToken,
      );

      expect(await storedRefreshToken()).toBe(fakeChowdeck.latestRefreshToken);
      expect(await pendingSignIns().countDocuments()).toBe(0);

      expect(
        stored?.grantExpiresAt.getTime() - stored?.connectedAt.getTime(),
      ).toBe(30 * 24 * 60 * 60 * 1000);
    });

    it('refuses a return path that is not ours', async () => {
      await send('post', '/api/chowdeck/connect', {
        returnTo: 'https://evil.test/chat',
      }).expect(400);
    });

    it('refuses an unknown or reused state', async () => {
      const { code, state } = await startSignIn();

      await send('post', '/api/chowdeck/callback', {
        code,
        state: 'not-a-state',
      }).expect(400);

      await send('post', '/api/chowdeck/callback', { code, state }).expect(200);
      await send('post', '/api/chowdeck/callback', { code, state }).expect(400);
    });

    it('refuses an expired state', async () => {
      const { code, state } = await startSignIn();

      await pendingSignIns().updateOne(
        { state },
        { $set: { expiresAt: new Date(Date.now() - 1000) } },
      );

      await send('post', '/api/chowdeck/callback', { code, state }).expect(400);
    });

    it("refuses another user's state", async () => {
      const { code, state } = await startSignIn();

      ({ cookie } = await signUp(app, { email: 'bola@example.com' }));

      await send('post', '/api/profiles', {
        diets: [],
        leaveOut: [],
        usualSpend: 'any',
      }).expect(201);

      await send('post', '/api/chowdeck/callback', { code, state }).expect(400);
    });

    it('checks the issuer Chowdeck names in its redirect', async () => {
      const wrong = await startSignIn();

      const refused = await send('post', '/api/chowdeck/callback', {
        ...wrong,
        iss: 'https://evil.test',
      }).expect(422);

      expect(refused.body.code).toBe('chowdeck-request-failed');
      expect(await connectionOf()).toBeNull();

      const right = await startSignIn();

      await send('post', '/api/chowdeck/callback', {
        ...right,
        iss: 'https://mcp.chowdeck.test',
      }).expect(200);
    });

    it('keeps the default address when the user signs in again', async () => {
      await connect();

      await send('patch', '/api/chowdeck/connection', {
        defaultAddressId: 502,
      }).expect(200);

      await connect();

      const connection = await send('get', '/api/chowdeck/connection').expect(
        200,
      );

      expect(connection.body.defaultAddress).toMatchObject({ id: 502 });

      expect(await connectionOf()).toMatchObject({
        generation: 2,
        createdAt: expect.any(Date),
      });
    });

    it('gives 422 when Chowdeck refuses the code', async () => {
      const { code, state } = await startSignIn();
      fakeChowdeck.refuseCodes = true;

      const response = await send('post', '/api/chowdeck/callback', {
        code,
        state,
      }).expect(422);

      expect(response.body.code).toBe('chowdeck-request-failed');
      expect(await connectionOf()).toBeNull();
    });

    it('gives 503 when Chowdeck is down', async () => {
      fakeChowdeck.tokenFailure = { status: 503 };
      const { code, state } = await startSignIn();

      const callback = await send('post', '/api/chowdeck/callback', {
        code,
        state,
      }).expect(503);

      expect(callback.body.code).toBe('chowdeck-unavailable');

      fakeChowdeck.mcpFailure = 'network';

      const connect = await send('post', '/api/chowdeck/connect', {
        returnTo: '/chat',
      });

      // Discovery reads metadata, not the MCP endpoint, so it still works.
      expect(connect.status).toBe(200);
    });

    it('disconnects locally', async () => {
      await connect();

      await send('delete', '/api/chowdeck/connection').expect(204);

      const connection = await send('get', '/api/chowdeck/connection').expect(
        200,
      );

      expect(connection.body).toEqual({
        status: 'not-connected',
        defaultAddress: null,
        connectedAt: null,
      });
    });
  });

  describe('status from our database', () => {
    it('is reconnect-required past day 30, with no call to Chowdeck', async () => {
      await connect();

      await connections().updateOne(
        { user: new Types.ObjectId(userId) },
        { $set: { grantExpiresAt: new Date(Date.now() - 1000) } },
      );

      fakeChowdeck.requests.length = 0;

      const connection = await send('get', '/api/chowdeck/connection').expect(
        200,
      );

      expect(connection.body.status).toBe('reconnect-required');

      const addresses = await send('get', '/api/chowdeck/addresses').expect(
        409,
      );

      expect(addresses.body.code).toBe('chowdeck-reconnect-required');
      expect(fakeChowdeck.requests).toEqual([]);
    });

    it('is not-connected for a grant from the other environment', async () => {
      await connect();

      await connections().updateOne(
        { user: new Types.ObjectId(userId) },
        { $set: { environment: 'sandbox' } },
      );

      const connection = await send('get', '/api/chowdeck/connection').expect(
        200,
      );

      expect(connection.body.status).toBe('not-connected');
    });
  });

  describe('refresh', () => {
    it('refreshes on a 401 and saves the rotated pair', async () => {
      await connect();
      const before = await connectionOf();
      fakeChowdeck.expireAccessTokens();

      await send('get', '/api/chowdeck/addresses').expect(200);

      const after = await connectionOf();
      expect(await storedRefreshToken()).toBe(fakeChowdeck.latestRefreshToken);
      expect(after?.generation).toBe((before?.generation ?? 0) + 1);
      // A refresh doesn't extend the 30 days.
      expect(after?.grantExpiresAt).toEqual(before?.grantExpiresAt);
    });

    it('keeps the newer pair when two requests refresh at once', async () => {
      await connect();
      fakeChowdeck.expireAccessTokens();
      // The loser's refresh is refused after the winner saved its new pair.
      fakeChowdeck.raceRefreshes = true;

      const [first, second] = await Promise.all([
        send('get', '/api/chowdeck/addresses'),
        send('get', '/api/chowdeck/addresses'),
      ]);

      expect(fakeChowdeck.refusedRefreshes).toBe(1);
      expect([first.status, second.status]).toEqual([200, 200]);
      expect((await connectionOf())?.status).toBe('connected');
      expect(await storedRefreshToken()).toBe(fakeChowdeck.latestRefreshToken);
    });

    it('asks for a new sign-in when the stored tokens can no longer be read', async () => {
      await connect();

      await connections().updateOne(
        { user: new Types.ObjectId(userId) },
        { $set: { 'tokens.data': Buffer.from('damaged').toString('base64') } },
      );

      const response = await send('get', '/api/chowdeck/addresses').expect(409);

      expect(response.body.code).toBe('chowdeck-reconnect-required');

      expect(await connectionOf()).toMatchObject({
        status: 'reconnect-required',
        tokens: null,
      });
    });

    it('clears the tokens and asks for a new sign-in when Chowdeck refuses the refresh', async () => {
      await connect();
      fakeChowdeck.expireAccessTokens();
      fakeChowdeck.refuseRefresh = true;

      const response = await send('get', '/api/chowdeck/addresses').expect(409);

      expect(response.body.code).toBe('chowdeck-reconnect-required');

      expect(await connectionOf()).toMatchObject({
        status: 'reconnect-required',
        tokens: null,
      });

      const connection = await send('get', '/api/chowdeck/connection').expect(
        200,
      );

      expect(connection.body.status).toBe('reconnect-required');
    });

    it('keeps the tokens when the refresh fails on a 5xx', async () => {
      await connect();
      const refreshToken = await storedRefreshToken();
      fakeChowdeck.expireAccessTokens();
      fakeChowdeck.tokenFailure = { status: 502 };

      const response = await send('get', '/api/chowdeck/addresses').expect(503);

      expect(response.body.code).toBe('chowdeck-unavailable');
      expect((await connectionOf())?.status).toBe('connected');
      expect(await storedRefreshToken()).toBe(refreshToken);
    });

    it('asks for a new sign-in on 403 insufficient_scope', async () => {
      await connect();

      fakeChowdeck.mcpFailure = {
        status: 403,
        wwwAuthenticate:
          'Bearer error="insufficient_scope", scope="addresses:read"',
      };

      const response = await send('get', '/api/chowdeck/addresses').expect(409);

      expect(response.body.code).toBe('chowdeck-reconnect-required');
      expect((await connectionOf())?.status).toBe('reconnect-required');
    });

    it('keeps the tokens on any other 403', async () => {
      await connect();
      const refreshToken = await storedRefreshToken();
      fakeChowdeck.mcpFailure = { status: 403 };

      const response = await send('get', '/api/chowdeck/addresses').expect(503);

      expect(response.body.code).toBe('chowdeck-unavailable');
      expect((await connectionOf())?.status).toBe('connected');
      expect(await storedRefreshToken()).toBe(refreshToken);
    });
  });

  describe('address routes', () => {
    it('lists the saved addresses, keeping only the named fields', async () => {
      await connect();

      const response = await send('get', '/api/chowdeck/addresses').expect(200);

      expect(response.body.addresses[0]).toEqual({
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

      expect(fakeChowdeck.toolCalls).toEqual([
        { name: 'get_saved_addresses', args: {} },
      ]);
    });

    it('searches, resolves with the same session token, and saves a confirmed address', async () => {
      await connect();

      const search = await send(
        'get',
        '/api/chowdeck/addresses/search?q=12%20Admiralty&sessionToken=search-1',
      ).expect(200);

      expect(search.body.suggestions).toEqual([
        {
          placeId: 'place-1',
          description: '12 Admiralty Way, Lekki Phase 1, Lagos',
        },
      ]);

      const resolved = await send('post', '/api/chowdeck/addresses/resolve', {
        placeId: 'place-1',
        sessionToken: 'search-1',
      }).expect(200);

      const saved = await send('post', '/api/chowdeck/addresses', {
        ...resolved.body.address,
        houseNumber: 'Flat 4B',
        tag: 'home',
      }).expect(201);

      expect(saved.body.address).toMatchObject({ id: 503, tag: 'Home' });

      expect(fakeChowdeck.toolCalls.map((call) => call.args)).toEqual([
        { query: '12 Admiralty', session_token: 'search-1' },
        { place_id: 'place-1', session_token: 'search-1' },
        expect.objectContaining({
          house_number: 'Flat 4B',
          tag: 'Home',
          confirmed: true,
        }),
      ]);
    });

    it('validates what it sends to Chowdeck', async () => {
      await connect();

      await send(
        'get',
        '/api/chowdeck/addresses/search?q=&sessionToken=s',
      ).expect(400);

      await send('post', '/api/chowdeck/addresses/resolve', {}).expect(400);

      await send('post', '/api/chowdeck/addresses', { street: 'x' }).expect(
        400,
      );

      expect(fakeChowdeck.toolCalls).toEqual([]);
    });

    it('sets a saved address as the default, and refuses one that is not saved', async () => {
      await connect();

      const updated = await send('patch', '/api/chowdeck/connection', {
        defaultAddressId: 502,
      }).expect(200);

      expect(updated.body.defaultAddress).toEqual({
        id: 502,
        label: '3 Alfred Rewane Road, Ikoyi',
      });

      const refused = await send('patch', '/api/chowdeck/connection', {
        defaultAddressId: 999,
      }).expect(422);

      expect(refused.body.code).toBe('chowdeck-request-failed');
    });

    it('forgets a default the user deleted on Chowdeck, and keeps one still saved', async () => {
      await connect();

      await send('patch', '/api/chowdeck/connection', {
        defaultAddressId: 502,
      }).expect(200);

      await send('get', '/api/chowdeck/addresses').expect(200);
      const kept = await send('get', '/api/chowdeck/connection').expect(200);

      expect(kept.body.defaultAddress).toEqual({
        id: 502,
        label: '3 Alfred Rewane Road, Ikoyi',
      });

      await connections().updateOne(
        { user: new Types.ObjectId(userId) },
        { $set: { defaultAddress: { id: 777, label: 'Deleted on Chowdeck' } } },
      );

      await send('get', '/api/chowdeck/addresses').expect(200);

      const cleared = await send('get', '/api/chowdeck/connection').expect(200);
      expect(cleared.body.defaultAddress).toBeNull();
    });

    it('gives 409 not-connected before any sign-in', async () => {
      const response = await send('get', '/api/chowdeck/addresses').expect(409);

      expect(response.body).toMatchObject({
        statusCode: 409,
        code: 'chowdeck-not-connected',
      });
    });

    it('gives 503 unavailable on a 5xx, a network error or a timeout, and keeps the tokens', async () => {
      await connect();

      for (const failure of [{ status: 500 }, 'network', 'hang'] as const) {
        fakeChowdeck.mcpFailure = failure;

        const response = await send('get', '/api/chowdeck/addresses').expect(
          503,
        );

        expect(response.body.code).toBe('chowdeck-unavailable');
      }

      expect((await connectionOf())?.status).toBe('connected');
      expect(await storedRefreshToken()).toBe(fakeChowdeck.latestRefreshToken);
    });

    it('gives 422 request-failed when Chowdeck answers with a failed result', async () => {
      await connect();
      fakeChowdeck.tools.resolve_address = () => FAILED_TOOL_RESULT;

      const response = await send('post', '/api/chowdeck/addresses/resolve', {
        latitude: 6.4,
        longitude: 3.4,
      }).expect(422);

      expect(response.body.code).toBe('chowdeck-request-failed');
      expect((await connectionOf())?.status).toBe('connected');
    });

    it('gives 422 when a result says it failed without isError', async () => {
      await connect();

      fakeChowdeck.tools.get_saved_addresses = () => ({
        content: [{ type: 'text', text: JSON.stringify({ status: 'failed' }) }],
      });

      const response = await send('get', '/api/chowdeck/addresses').expect(422);

      expect(response.body.code).toBe('chowdeck-request-failed');
    });
  });
});
