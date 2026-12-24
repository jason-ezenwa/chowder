import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  connectChowdeck,
  findConnection,
  setConnection,
} from '../../../../test/integration/chowdeck-fixtures';
import { SPIKE } from '../../../../test/fixtures/chowdeck/agent-results';
import { createTestApp } from '../../../../test/integration/create-test-app';
import {
  fakeAnthropicApi,
  type AnthropicReply,
} from '../../../../test/integration/fake-anthropic-api';
import {
  FAILED_TOOL_RESULT,
  fakeChowdeck,
  refused,
} from '../../../../test/integration/fake-chowdeck';
import {
  runTools,
  type ToolCall,
} from '../../../../test/integration/run-tools';
import {
  findChat,
  findMessages,
  seedOnboarded,
} from '../../../../test/integration/session-fixtures';
import { signUp, TEST_ORIGIN } from '../../../lib/__integration__/sign-up.fixture';

const OUR_TOOLS = [
  'place_order',
  'quote_order',
  'recommend_meals',
  'save_meal_plan',
  'show_chowdeck_connect',
];

// The allowlisted Chowdeck tools, offered whatever the connection's state.
// Payment and checkout tools stay with the server.
const CHOWDECK_TOOLS = [
  'create_cart',
  'get_cart',
  'get_order_status',
  'get_order_timeline',
  'get_saved_addresses',
  'get_restaurant_menu',
  'get_vendor_catalog',
  'get_voucher_balances',
  'search_products',
  'search_restaurants',
  'search_vendors',
  'update_cart',
];

const ALL_TOOLS = [...OUR_TOOLS, ...CHOWDECK_TOOLS].sort();

describe('Agent with Chowdeck (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  async function onboardedUser() {
    const user = await signUp(app);
    await seedOnboarded(user.userId);
    return user;
  }

  async function connectedUser() {
    const user = await onboardedUser();
    await connectChowdeck(app, user.cookie, user.userId);
    fakeChowdeck.requests.length = 0;
    return user;
  }

  // The tool parts of the reply the turn stored.
  async function storedToolParts(userId: string) {
    const [chat] = await findChat(userId);
    const messages = await findMessages(chat._id.toHexString());
    const reply = messages.findLast(({ role }) => role === 'assistant');

    return (reply?.parts ?? []).filter(({ type }: { type: string }) =>
      type.startsWith('tool-'),
    );
  }

  // A turn calling one tool per step, so each call sees the one before it.
  async function runSteps(cookie: string[], calls: ToolCall[]) {
    fakeAnthropicApi.reply(
      ...calls.slice(0, -1).map(
        ({ name, input }, index): AnthropicReply => ({
          kind: 'stream',
          blocks: [
            { type: 'tool_use', id: `toolu_step_${index}`, name, input },
          ],
          stopReason: 'tool_use',
        }),
      ),
    );

    await runTools(app, cookie, calls.slice(-1));
  }

  const sentTools = (index = 0) =>
    (fakeAnthropicApi.requests[index].tools ?? [])
      .map(({ name }) => name)
      .sort();

  const sentSystem = (index = 0) =>
    (fakeAnthropicApi.requests[index].system ?? []).map(({ text }) => text);

  describe('connected', () => {
    it('offers only the allowlist, never checkout or payment, with the default address by id and label', async () => {
      // Production's 21 tools, cart and checkout included.
      for (const { name } of SPIKE.tools.tools) {
        fakeChowdeck.tools[name] ??= () => FAILED_TOOL_RESULT;
      }

      const { cookie, userId } = await connectedUser();

      await runTools(app, cookie, []);

      expect(sentTools()).toEqual(ALL_TOOLS);

      const connection = sentSystem()[2];
      expect(connection).toContain('Chowdeck is connected');
      expect(connection).toContain('"id":501');
      expect(connection).toContain('"label":"12 Admiralty Way, Lekki Phase 1"');
      // Only the id and label; the address's other fields stay out.
      expect(connection).not.toContain('Flat 4B');
      expect(sentSystem()[0]).not.toMatch(/search_restaurants|recommend_meals/);

      await expect(findConnection(userId)).resolves.toMatchObject({
        status: 'connected',
      });
    });

    it('stores and sends back the trimmed result, never the raw one', async () => {
      const { cookie, userId } = await connectedUser();

      await runTools(app, cookie, [
        { name: 'get_restaurant_menu', input: { vendor_id: 174948 } },
      ]);

      const [part] = await storedToolParts(userId);

      expect(part).toMatchObject({
        type: 'tool-get_restaurant_menu',
        state: 'output-available',
        toolMetadata: { icon: 'list', active: 'Reading the menu' },
        output: {
          ok: true,
          data: {
            dishes: expect.arrayContaining([
              expect.objectContaining({
                id: 5943241,
                name: 'Suya Rice',
                price: 750000,
                image:
                  'https://files.chowdeck.com/images/2026/2026-10-20/0rvb952NfH5L7Lises0ee.PNG',
              }),
            ]),
          },
        },
      });

      for (const stored of [
        JSON.stringify(part),
        JSON.stringify(fakeAnthropicApi.requests[1].messages),
      ]) {
        expect(stored).not.toContain('cost_price');
        expect(stored).not.toContain('commission_percent');
        expect(stored).not.toContain('menu_group_ids');
      }
    });

    describe('dish photos', () => {
      const suyaRice = {
        title: 'Suya Rice',
        restaurant: 'Rice & Co. -  Lekki',
        price: 750000,
        vendorId: 174948,
        itemId: 5943241,
      };
      const suyaRicePhoto =
        'https://files.chowdeck.com/images/2026/2026-10-20/0rvb952NfH5L7Lises0ee.PNG';

      const jollof = {
        title: 'Jollof',
        restaurant: 'Mori Alase',
        price: 80000,
        vendorId: 145228,
        itemId: 4606891,
      };
      const jollofPhoto =
        'https://files.chowdeck.com/images/2026/2026-06-21/mDYAkuOAGe45dKtT1qquI.png';

      const unknown = { ...jollof, title: 'Not on a menu', itemId: 1 };

      it('puts each photo Chowdeck sent on the card, from this turn or an earlier one', async () => {
        const { cookie, userId } = await connectedUser();
        await runTools(app, cookie, [
          { name: 'get_restaurant_menu', input: { vendor_id: 174948 } },
        ]);

        await runSteps(cookie, [
          { name: 'search_products', input: { query: 'jollof' } },
          {
            name: 'recommend_meals',
            input: { meals: [suyaRice, jollof, unknown] },
          },
        ]);

        const card = (await storedToolParts(userId)).at(-1);

        expect(card.output).toEqual({
          ok: true,
          meals: [
            { ...suyaRice, image: suyaRicePhoto },
            { ...jollof, image: jollofPhoto },
            unknown,
          ],
        });
      });

      it('never asks the model for a photo, and ignores one it sends', async () => {
        const { cookie, userId } = await connectedUser();

        await runSteps(cookie, [
          { name: 'get_restaurant_menu', input: { vendor_id: 174948 } },
          {
            name: 'recommend_meals',
            input: {
              meals: [suyaRice, unknown].map((meal) => ({
                ...meal,
                image: 'https://files.chowdeck.com/miscopied.png',
              })),
            },
          },
        ]);

        const card = (await storedToolParts(userId)).at(-1);
        expect(card.output.meals).toEqual([
          { ...suyaRice, image: suyaRicePhoto },
          unknown,
        ]);

        for (const name of ['recommend_meals', 'save_meal_plan']) {
          const sent = fakeAnthropicApi.requests[0].tools?.find(
            (sentTool) => sentTool.name === name,
          ) as { input_schema?: object };

          expect(JSON.stringify(sent.input_schema)).toContain('itemId');
          expect(JSON.stringify(sent.input_schema)).not.toContain('image');
        }
      });

      it("keeps the card's dishes out of what the model reads back", async () => {
        const { cookie } = await connectedUser();

        // The leftover closing line answers the next turn.
        await runTools(app, cookie, [
          { name: 'recommend_meals', input: { meals: [suyaRice] } },
        ]);
        const nextTurn = fakeAnthropicApi.requests.length;
        await runTools(app, cookie, []);

        const results = fakeAnthropicApi.requests[nextTurn].messages
          .flatMap(({ content }) => (Array.isArray(content) ? content : []))
          .filter(({ type }) => type === 'tool_result');

        expect(results).toHaveLength(1);
        expect(JSON.stringify(results[0])).toContain('{\\"ok\\":true}');
      });

      it('saves the photos with a meal plan', async () => {
        const { cookie } = await connectedUser();

        await runSteps(cookie, [
          { name: 'get_restaurant_menu', input: { vendor_id: 174948 } },
          {
            name: 'save_meal_plan',
            input: {
              weekOf: '2026-12-14',
              days: [{ day: 'mon', meal: suyaRice }],
            },
          },
        ]);

        const response = await request(app.getHttpServer())
          .get('/api/meal-plans/current')
          .set('Origin', TEST_ORIGIN)
          .set('Cookie', cookie)
          .expect(200);

        expect(response.body.plan.days).toEqual([
          { day: 'mon', meal: { ...suyaRice, image: suyaRicePhoto } },
        ]);
      });
    });

    it('searches restaurants only, whatever the model asks', async () => {
      const { cookie } = await connectedUser();

      await runTools(app, cookie, [
        { name: 'search_vendors', input: { query: 'rice', address_id: 501 } },
      ]);

      const sentSchema = fakeAnthropicApi.requests[0].tools?.find(
        ({ name }) => name === 'search_vendors',
      ) as { input_schema?: { properties?: object }; description?: string };

      expect(sentSchema.input_schema?.properties).not.toHaveProperty(
        'vendor_type',
      );

      expect(sentSchema.description).toContain('only searches restaurants');

      expect(
        fakeChowdeck.toolCalls.find(({ name }) => name === 'search_vendors'),
      ).toEqual({
        name: 'search_vendors',
        args: { query: 'rice', address_id: 501, vendor_type: 'restaurant' },
      });
    });

    it('tells the model to read the menu again before building or changing a cart', async () => {
      const { cookie } = await connectedUser();

      await runTools(app, cookie, []);

      for (const cartTool of ['create_cart', 'update_cart']) {
        const sent = fakeAnthropicApi.requests[0].tools?.find(
          ({ name }) => name === cartTool,
        ) as { description?: string };

        expect(sent.description).toContain("Read the restaurant's menu");
      }
    });

    it("answers a failed Chowdeck result with the fixed failure and Chowdeck's reason", async () => {
      const { cookie, userId } = await connectedUser();
      fakeChowdeck.tools.search_restaurants = () => FAILED_TOOL_RESULT;

      await runTools(app, cookie, [
        { name: 'search_restaurants', input: { query: 'rice' } },
      ]);

      const [part] = await storedToolParts(userId);

      expect(part.output).toEqual({
        ok: false,
        code: 'chowdeck-request-failed',
        message:
          "Chowdeck couldn't complete that step; its reason, when it gave one, is in reason. Tell the user, and fix the request or suggest trying again.",
        note: "Chowdeck couldn't do that",
        reason: 'Address not found',
      });
    });

    it('sends a refused cart back with the reason and a push to read the menu again', async () => {
      const { cookie, userId } = await connectedUser();

      fakeChowdeck.tools.create_cart = () =>
        refused({ status: 'failed', message: 'Some group items do not exist' });

      await runTools(app, cookie, [
        {
          name: 'create_cart',
          input: {
            vendor_id: 174948,
            address_id: 501,
            items: [{ item_id: 1, type: 'menu', quantity: 1 }],
          },
        },
      ]);

      const [part] = await storedToolParts(userId);

      expect(part.output).toMatchObject({
        ok: false,
        code: 'chowdeck-request-failed',
        reason: 'Some group items do not exist',
        message: expect.stringContaining("read the restaurant's menu again"),
      });
    });

    it('asks for a new sign-in when Chowdeck refuses the grant mid-turn', async () => {
      const { cookie, userId } = await connectedUser();

      fakeChowdeck.tools.search_restaurants = () => {
        fakeChowdeck.expireAccessTokens();
        fakeChowdeck.refuseRefresh = true;
        return FAILED_TOOL_RESULT;
      };

      fakeChowdeck.tools.get_restaurant_menu = () => FAILED_TOOL_RESULT;

      await runSteps(cookie, [
        { name: 'search_restaurants', input: {} },
        { name: 'get_restaurant_menu', input: {} },
      ]);

      const [, menu] = await storedToolParts(userId);

      expect(menu.output).toMatchObject({
        ok: false,
        code: 'chowdeck-reconnect-required',
      });

      await expect(findConnection(userId)).resolves.toMatchObject({
        status: 'reconnect-required',
        tokens: null,
      });
    });

    it('forgets a default deleted on Chowdeck once the agent lists the addresses', async () => {
      const { cookie, userId } = await connectedUser();

      await setConnection(userId, {
        defaultAddress: { id: 777, label: 'Deleted on Chowdeck' },
      });

      await runTools(app, cookie, [{ name: 'get_saved_addresses', input: {} }]);

      const addresses = fakeAnthropicApi.requests[0].tools?.find(
        ({ name }) => name === 'get_saved_addresses',
      );

      expect(addresses?.description).toContain(
        'when a search on the default address fails',
      );

      await expect(findConnection(userId)).resolves.toMatchObject({
        defaultAddress: null,
      });

      const nextTurn = fakeAnthropicApi.requests.length;
      await runTools(app, cookie, []);

      expect(sentSystem(nextTurn)[2]).toContain(
        'No default delivery address is set yet.',
      );
    });
  });

  describe('not connected', () => {
    it('keeps the Chowdeck tools offline and lets the agent show the connect card', async () => {
      const { cookie, userId } = await onboardedUser();

      await runTools(app, cookie, [
        { name: 'show_chowdeck_connect', input: { reason: 'connect' } },
      ]);

      expect(sentTools()).toEqual(ALL_TOOLS);
      expect(sentSystem()[2]).toContain('Chowdeck is not connected');
      expect(sentSystem()[2]).toMatch(/Today is \w+day, \d{4}-\d{2}-\d{2}\./);
      expect(fakeChowdeck.requests).toHaveLength(0);

      const [part] = await storedToolParts(userId);

      expect(part).toMatchObject({
        type: 'tool-show_chowdeck_connect',
        input: { reason: 'connect' },
        output: { ok: true },
        toolMetadata: { icon: 'plug' },
      });
    });

    it('answers a Chowdeck tool by saying to show the connect card, without calling Chowdeck', async () => {
      const { cookie, userId } = await onboardedUser();

      await runTools(app, cookie, [
        { name: 'search_restaurants', input: { query: 'pizza' } },
      ]);

      expect(fakeChowdeck.requests).toHaveLength(0);

      const [part] = await storedToolParts(userId);

      expect(part).toMatchObject({
        type: 'tool-search_restaurants',
        output: {
          ok: false,
          code: 'chowdeck-not-connected',
          message: "Chowdeck isn't connected. Show the connect card.",
        },
      });
    });
  });

  describe('reconnect-required', () => {
    it('says so past day 30, with no call to Chowdeck, and shows the reconnect card', async () => {
      const { cookie, userId } = await connectedUser();
      await setConnection(userId, { grantExpiresAt: new Date(Date.now() - 1) });

      await runTools(app, cookie, [
        { name: 'show_chowdeck_connect', input: { reason: 'reconnect' } },
      ]);

      expect(sentTools()).toEqual(ALL_TOOLS);
      expect(sentSystem()[2]).toContain('Chowdeck needs reconnecting');
      expect(fakeChowdeck.requests).toHaveLength(0);

      const [part] = await storedToolParts(userId);
      expect(part).toMatchObject({ input: { reason: 'reconnect' } });
    });

    it('says so when Chowdeck refuses the grant as the turn opens', async () => {
      const { cookie, userId } = await connectedUser();
      fakeChowdeck.expireAccessTokens();
      fakeChowdeck.refuseRefresh = true;

      await runTools(app, cookie, []);

      expect(sentTools()).toEqual(ALL_TOOLS);
      expect(sentSystem()[2]).toContain('Chowdeck needs reconnecting');

      await expect(findConnection(userId)).resolves.toMatchObject({
        status: 'reconnect-required',
      });
    });
  });

  describe('unavailable', () => {
    it('keeps the Chowdeck tools offline, says so, and keeps the tokens', async () => {
      const { cookie, userId } = await connectedUser();
      const before = await findConnection(userId);
      fakeChowdeck.mcpFailure = { status: 503 };

      await runTools(app, cookie, []);

      expect(sentTools()).toEqual(ALL_TOOLS);
      expect(sentSystem()[2]).toContain("Chowdeck isn't responding");

      const after = await findConnection(userId);
      expect(after).toMatchObject({ status: 'connected' });
      expect(after?.tokens).toEqual(before?.tokens);
    });

    it('answers a tool that times out mid-turn as unavailable', async () => {
      const { cookie, userId } = await connectedUser();

      fakeChowdeck.tools.search_restaurants = () => {
        fakeChowdeck.mcpFailure = 'hang';
        return FAILED_TOOL_RESULT;
      };

      await runSteps(cookie, [
        { name: 'search_restaurants', input: {} },
        { name: 'get_restaurant_menu', input: {} },
      ]);

      const [, menu] = await storedToolParts(userId);

      expect(menu.output).toMatchObject({
        ok: false,
        code: 'chowdeck-unavailable',
        note: "Chowdeck isn't responding",
      });

      await expect(findConnection(userId)).resolves.toMatchObject({
        status: 'connected',
      });
    });
  });
});
