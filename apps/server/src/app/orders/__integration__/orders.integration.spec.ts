import { setTimeout as sleep } from 'node:timers/promises';
import { INestApplication } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  CHECKOUT_FAILED,
  CHOWDECK_ORDER_ID,
  CARD_REFUSED,
  CONFIRMED,
  ORDER_CARD_ID,
  ORDER_CART_ID,
  ORDER_VENDOR_ID,
  orderStatus,
  preparedCheckout,
  WALLET_SHORT,
  VOUCHER_CODE,
  VOUCHER_DISCOUNT,
} from '../../../../test/fixtures/chowdeck/orders';
import { connectChowdeck } from '../../../../test/integration/chowdeck-fixtures';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import { fakeAnthropicApi } from '../../../../test/integration/fake-anthropic-api';
import { fakeChowdeck, json, refused } from '../../../../test/integration/fake-chowdeck';
import {
  findChat,
  findMessages,
  seedOnboarded,
} from '../../../../test/integration/session-fixtures';
import { signUp, TEST_ORIGIN } from '../../../lib/__integration__/sign-up.fixture';
import { QuotesService } from '../quotes.service';

type User = { cookie: string[]; userId: string };

type StoredPart = {
  type: string;
  state?: string;
  toolCallId?: string;
  input?: { quote_id?: string };
  output?: Record<string, unknown>;
  approval?: { id: string; approved?: boolean; reason?: string };
};

const QUOTE_INPUT = {
  vendor_id: ORDER_VENDOR_ID,
  cart_id: ORDER_CART_ID,
  address_id: 501,
  restaurant_name: 'Ember & Leaf',
};

describe('Ordering (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    fakeChowdeck.toolCalls.length = 0;
  });

  async function connectedUser(email?: string): Promise<User> {
    const user = await signUp(app, { email });
    await seedOnboarded(user.userId);
    await connectChowdeck(app, user.cookie, user.userId);
    fakeChowdeck.toolCalls.length = 0;
    return user;
  }

  const api = (user: User) => ({
    get: (path: string) =>
      request(app.getHttpServer())
        .get(path)
        .set('Origin', TEST_ORIGIN)
        .set('Cookie', user.cookie),
    post: (path: string, body: object = {}) =>
      request(app.getHttpServer())
        .post(path)
        .set('Origin', TEST_ORIGIN)
        .set('Cookie', user.cookie)
        .send(body),
  });

  const calls = (name: string) =>
    fakeChowdeck.toolCalls.filter((call) => call.name === name);

  async function lastReplyParts(userId: string): Promise<StoredPart[]> {
    const [chat] = await findChat(userId);
    const messages = await findMessages(chat._id.toHexString());
    return messages.findLast(({ role }) => role === 'assistant')?.parts ?? [];
  }

  const partOf = (parts: StoredPart[], tool: string) =>
    parts.find(({ type }) => type === `tool-${tool}`);

  // The agent quotes the cart, then asks to place the order: the turn ends
  // on the confirmation card, waiting for the user.
  async function quoteAndAsk(user: User, message = 'Order the zobo.', input: object = QUOTE_INPUT) {
    fakeAnthropicApi.reply(
      {
        kind: 'stream',
        blocks: [{ type: 'tool_use', id: 'toolu_quote', name: 'quote_order', input }],
        stopReason: 'tool_use',
      },
      // The quote id is only known once the first step has run.
      (sent) => ({
        kind: 'stream',
        blocks: [
          {
            type: 'tool_use',
            id: 'toolu_place',
            name: 'place_order',
            input: { quote_id: /quote_id\\*":\\*"([a-f0-9]{24})/.exec(JSON.stringify(sent.messages))?.[1] ?? '' },
          },
        ],
        stopReason: 'tool_use',
      }),
    );

    const response = await api(user).post('/api/chat/turns', {
      message: { id: new Types.ObjectId().toHexString(), text: message },
    });

    expect(response.status).toBe(200);

    const place = partOf(await lastReplyParts(user.userId), 'place_order');
    expect(place?.state).toBe('approval-requested');

    return { quoteId: place!.input!.quote_id!, approvalId: place!.approval!.id };
  }

  async function confirm(user: User, approvalId: string, reply = 'Placed.') {
    fakeAnthropicApi.reply({ kind: 'stream', blocks: [{ type: 'text', text: reply }] });
    return api(user).post('/api/chat/turns', { approval: { id: approvalId, approved: true } });
  }

  describe('placing an order', () => {
    it('stops at the confirmation card without confirming anything', async () => {
      const user = await connectedUser();
      const { quoteId } = await quoteAndAsk(user);

      expect(calls('prepare_checkout')).toHaveLength(1);
      expect(calls('confirm_checkout')).toHaveLength(0);

      const quote = await api(user).get(`/api/orders/quotes/${quoteId}`).expect(200);
      expect(quote.body).toMatchObject({
        restaurant: { id: ORDER_VENDOR_ID, name: 'Ember & Leaf' },
        total: 180000,
        payment: { method: 'wallet', label: 'Wallet' },
        status: 'open',
      });
      // The model never sees the checkout token.
      expect(JSON.stringify(fakeAnthropicApi.requests.at(-1))).not.toContain('chk');
    });

    it('confirms once on approval, saves the order and tells the agent', async () => {
      const user = await connectedUser();
      const { approvalId } = await quoteAndAsk(user);
      const [chat] = await findChat(user.userId);
      const before = await findMessages(chat._id.toHexString());

      const response = await confirm(user, approvalId);
      expect(response.status).toBe(200);

      expect(calls('confirm_checkout')).toHaveLength(1);
      expect(calls('confirm_checkout')[0].args).toMatchObject({ confirmed: true });

      // The model read the placed result before its last reply.
      expect(JSON.stringify(fakeAnthropicApi.requests.at(-1)?.messages)).toContain('placed');

      // The reply carried on in the same message.
      const after = await findMessages(chat._id.toHexString());
      expect(after).toHaveLength(before.length);
      const place = partOf(after.at(-1)!.parts, 'place_order');
      expect(place).toMatchObject({ state: 'output-available', output: { ok: true, status: 'placed' } });

      const orders = await api(user).get('/api/orders').expect(200);
      expect(orders.body.orders).toEqual([
        expect.objectContaining({ restaurant: { id: ORDER_VENDOR_ID, name: 'Ember & Leaf' }, total: 180000, finished: false }),
      ]);
    });

    it('turns down a second answer to the same card', async () => {
      const user = await connectedUser();
      const { approvalId } = await quoteAndAsk(user);

      await confirm(user, approvalId);
      const again = await api(user).post('/api/chat/turns', { approval: { id: approvalId, approved: true } });

      expect(again.status).toBe(409);
      expect(again.body.code).toBe('no-pending-approval');
      expect(calls('confirm_checkout')).toHaveLength(1);
    });

    it('declines the card when the user sends a new message instead', async () => {
      const user = await connectedUser();
      await quoteAndAsk(user);

      fakeAnthropicApi.reply({ kind: 'stream', blocks: [{ type: 'text', text: 'Sure.' }] });
      await api(user)
        .post('/api/chat/turns', { message: { id: new Types.ObjectId().toHexString(), text: 'Actually, wait.' } })
        .expect(200);

      const [chat] = await findChat(user.userId);
      const messages = await findMessages(chat._id.toHexString());
      const asked = messages.at(-3)!;
      expect(partOf(asked.parts, 'place_order')).toMatchObject({
        state: 'approval-responded',
        approval: { approved: false },
      });
      expect(calls('confirm_checkout')).toHaveLength(0);
      expect(JSON.stringify(fakeAnthropicApi.requests.at(-1)?.messages)).toContain('instead of confirming');
    });

    it('places nothing once the quote has expired', async () => {
      const user = await connectedUser();
      const { quoteId, approvalId } = await quoteAndAsk(user);

      await getTestDatabase()
        .collection('quotes')
        .updateOne({ _id: new Types.ObjectId(quoteId) }, { $set: { expiresAt: new Date(Date.now() - 1000) } });

      await confirm(user, approvalId, 'It expired.');

      expect(calls('confirm_checkout')).toHaveLength(0);
      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place?.output).toMatchObject({ ok: false, status: 'expired' });
    });

    it('quotes with the card when the wallet is short', async () => {
      const user = await connectedUser();
      fakeChowdeck.tools.prepare_checkout = (args) =>
        args.payment_method === 'wallet' ? refused(WALLET_SHORT) : json(preparedCheckout(args));

      const { quoteId } = await quoteAndAsk(user);

      const quote = await api(user).get(`/api/orders/quotes/${quoteId}`).expect(200);
      expect(quote.body).toMatchObject({
        total: 185000,
        payment: { method: 'card', id: ORDER_CARD_ID },
        paymentOptions: [
          expect.objectContaining({ method: 'wallet', eligible: false }),
          expect.objectContaining({ method: 'card', eligible: true }),
        ],
      });
    });

    it('says the wallet is short, and by how much, when Chowdeck refuses the confirm', async () => {
      const user = await connectedUser();
      const { approvalId } = await quoteAndAsk(user);
      fakeChowdeck.tools.confirm_checkout = () => refused(WALLET_SHORT);

      await confirm(user, approvalId, 'Top up first.');

      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place?.output).toEqual({
        ok: false,
        status: 'wallet-short',
        shortfall: 180000,
        note: 'Not enough in your Chowdeck wallet',
      });
    });

    it("passes on Chowdeck's reason when it refuses the card at confirm", async () => {
      const user = await connectedUser();
      const { quoteId, approvalId } = await quoteAndAsk(user);
      await api(user).post(`/api/orders/quotes/${quoteId}/payment`, { method: 'card', paymentMethodId: ORDER_CARD_ID }).expect(200);
      fakeChowdeck.tools.confirm_checkout = () => refused(CARD_REFUSED);

      await confirm(user, approvalId, 'Card refused.');

      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place?.output).toEqual({
        ok: false,
        status: 'card-refused',
        reason: CARD_REFUSED.message,
        note: 'Chowdeck refused your card',
      });
    });

    it("says not placed, with Chowdeck's reason, when it refuses a wallet order without a shortfall", async () => {
      const user = await connectedUser();
      const { approvalId } = await quoteAndAsk(user);
      fakeChowdeck.tools.confirm_checkout = () => refused({ status: 'failed', message: 'Vendor closed' });

      await confirm(user, approvalId, 'Not placed.');

      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place?.output).toMatchObject({ ok: false, status: 'not-placed', reason: 'Vendor closed' });
    });

    it('says the card was refused when its payment fails, and saves no order', async () => {
      const user = await connectedUser();
      const { quoteId, approvalId } = await quoteAndAsk(user);
      await api(user).post(`/api/orders/quotes/${quoteId}/payment`, { method: 'card', paymentMethodId: ORDER_CARD_ID }).expect(200);
      fakeChowdeck.tools.get_checkout_status = () => json(CHECKOUT_FAILED);

      await confirm(user, approvalId, 'Payment failed.');

      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place?.output).toMatchObject({ ok: false, status: 'card-refused', reason: 'Card declined by the issuer' });
      const orders = await api(user).get('/api/orders').expect(200);
      expect(orders.body.orders).toEqual([]);
    });
  });

  describe('when things go wrong', () => {
    it('gives the approved call its real outcome when the reply after Confirm fails, so the chat still works', async () => {
      const user = await connectedUser();
      const { approvalId } = await quoteAndAsk(user);

      fakeAnthropicApi.reply({ kind: 'error', status: 400 });
      await api(user).post('/api/chat/turns', { approval: { id: approvalId, approved: true } });

      expect(calls('confirm_checkout')).toHaveLength(1);
      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place).toMatchObject({ state: 'output-available', output: { ok: true, status: 'placed' } });

      fakeAnthropicApi.reply({ kind: 'stream', blocks: [{ type: 'text', text: 'Your zobo is coming.' }] });
      await api(user)
        .post('/api/chat/turns', { message: { id: new Types.ObjectId().toHexString(), text: 'Did it go through?' } })
        .expect(200);

      const [chat] = await findChat(user.userId);
      const messages = await findMessages(chat._id.toHexString());
      expect(messages.at(-1)?.parts).toContainEqual(expect.objectContaining({ type: 'text', text: 'Your zobo is coming.' }));
    });

    it('confirms once when two confirms race for the same quote', async () => {
      const user = await connectedUser();
      const { quoteId } = await quoteAndAsk(user);
      const [chat] = await findChat(user.userId);
      const context = { userId: user.userId, sessionId: chat._id.toHexString() };
      const quotes = app.get(QuotesService);

      const results = await Promise.all([quotes.place(context, quoteId), quotes.place(context, quoteId)]);

      expect(calls('confirm_checkout')).toHaveLength(1);
      expect(results.map(({ status }) => status).sort()).toEqual(['placed', 'unknown']);
    });

    it('waits for a slow confirm past the usual time limit, so the order is saved', async () => {
      const user = await connectedUser();
      const { approvalId } = await quoteAndAsk(user);
      fakeChowdeck.tools.confirm_checkout = async () => {
        // The tests' limit for every other call is one second.
        await sleep(1500);
        return json(CONFIRMED);
      };

      await confirm(user, approvalId, 'Your zobo is coming.');

      expect(calls('confirm_checkout')).toHaveLength(1);
      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place?.output).toMatchObject({ ok: true, status: 'placed' });
    });

    it("leaves the outcome unknown and never retries when Chowdeck can't be reached at confirm", async () => {
      const user = await connectedUser();
      const { quoteId, approvalId } = await quoteAndAsk(user);
      fakeChowdeck.mcpFailure = 'network';

      await confirm(user, approvalId, 'Check the Chowdeck app.');
      fakeChowdeck.mcpFailure = null;

      const place = partOf(await lastReplyParts(user.userId), 'place_order');
      expect(place?.output).toMatchObject({ ok: false, status: 'unknown' });
      const stored = await getTestDatabase().collection('quotes').findOne({ _id: new Types.ObjectId(quoteId) });
      expect(stored?.status).toBe('unknown');
      // An unknown quote can't be confirmed again.
      const again = await api(user).post(`/api/orders/quotes/${quoteId}/refresh`);
      expect(again.body.code).toBe('quote-closed');
    });

    it("quotes nothing when the cart isn't the restaurant's active cart", async () => {
      const user = await connectedUser();
      fakeChowdeck.tools.get_cart = () =>
        json({ status: 'success', message: 'No active cart found for this vendor', code: 200, data: { cart_items: [], bag_information: {} } });
      fakeAnthropicApi.reply(
        { kind: 'stream', blocks: [{ type: 'tool_use', id: 'toolu_quote', name: 'quote_order', input: QUOTE_INPUT }], stopReason: 'tool_use' },
        { kind: 'stream', blocks: [{ type: 'text', text: 'Let me check the cart.' }] },
      );

      await api(user).post('/api/chat/turns', { message: { id: new Types.ObjectId().toHexString(), text: 'Order the zobo.' } }).expect(200);

      const quote = partOf(await lastReplyParts(user.userId), 'quote_order');
      expect(quote?.output).toMatchObject({ ok: true, payable: false, cart_not_found: true });
      expect(calls('prepare_checkout')).toHaveLength(0);
    });

    it('tries no card when Chowdeck refuses the wallet for another reason, and gives the agent its reason', async () => {
      const user = await connectedUser();
      fakeChowdeck.tools.prepare_checkout = () => refused({ status: 'failed', message: 'This restaurant is closed' });
      fakeAnthropicApi.reply(
        { kind: 'stream', blocks: [{ type: 'tool_use', id: 'toolu_quote', name: 'quote_order', input: QUOTE_INPUT }], stopReason: 'tool_use' },
        { kind: 'stream', blocks: [{ type: 'text', text: 'It is closed.' }] },
      );

      await api(user).post('/api/chat/turns', { message: { id: new Types.ObjectId().toHexString(), text: 'Order the zobo.' } }).expect(200);

      expect(calls('prepare_checkout')).toEqual([expect.objectContaining({ args: expect.objectContaining({ payment_method: 'wallet' }) })]);
      const quote = partOf(await lastReplyParts(user.userId), 'quote_order');
      expect(quote?.output).toMatchObject({ ok: false, code: 'chowdeck-request-failed', reason: 'This restaurant is closed' });
    });
  });

  describe('the confirmation card', () => {
    it("quotes with the user's voucher, shows the discount, and keeps it when payment changes", async () => {
      const user = await connectedUser();
      const { quoteId } = await quoteAndAsk(user, 'Order the zobo with my voucher.', { ...QUOTE_INPUT, voucher_code: VOUCHER_CODE });

      expect(calls('prepare_checkout')[0].args).toMatchObject({ promo_codes: [VOUCHER_CODE] });
      const quote = await api(user).get(`/api/orders/quotes/${quoteId}`).expect(200);
      expect(quote.body.total).toBe(180000 - VOUCHER_DISCOUNT);
      expect(quote.body.fees).toContainEqual({ label: 'Voucher', amount: -VOUCHER_DISCOUNT });

      const switched = await api(user)
        .post(`/api/orders/quotes/${quoteId}/payment`, { method: 'card', paymentMethodId: 31 })
        .expect(200);

      expect(switched.body.total).toBe(185000 - VOUCHER_DISCOUNT);
      expect(calls('prepare_checkout').at(-1)?.args).toMatchObject({ promo_codes: [VOUCHER_CODE], payment_method: 'card' });
    });

    it('prepares without a voucher when the user picked none', async () => {
      const user = await connectedUser();
      await quoteAndAsk(user);

      expect(calls('prepare_checkout')[0].args).not.toHaveProperty('promo_codes');
    });

    it('switches payment by preparing the quote again', async () => {
      const user = await connectedUser();
      const { quoteId } = await quoteAndAsk(user);

      const switched = await api(user)
        .post(`/api/orders/quotes/${quoteId}/payment`, { method: 'card', paymentMethodId: 31 })
        .expect(200);

      expect(switched.body).toMatchObject({ total: 185000, payment: { method: 'card', id: 31, label: 'visa debit card ending with 4242' } });
      expect(calls('prepare_checkout').at(-1)?.args).toMatchObject({ payment_method: 'card', payment_method_id: 31 });
    });

    it("shows Chowdeck's reason when it refuses the card switched to", async () => {
      const user = await connectedUser();
      const { quoteId } = await quoteAndAsk(user);
      fakeChowdeck.tools.prepare_checkout = (args) =>
        args.payment_method === 'card' ? refused(CARD_REFUSED) : json(preparedCheckout(args));

      const switched = await api(user).post(`/api/orders/quotes/${quoteId}/payment`, { method: 'card', paymentMethodId: ORDER_CARD_ID });

      expect(switched.status).toBe(400);
      expect(switched.body).toMatchObject({ code: 'card-refused', reason: CARD_REFUSED.message });
      const quote = await api(user).get(`/api/orders/quotes/${quoteId}`).expect(200);
      expect(quote.body.payment).toMatchObject({ method: 'wallet' });
    });

    it('says how short the wallet is on a new quote, and stops offering it', async () => {
      const user = await connectedUser();
      const { quoteId } = await quoteAndAsk(user);
      fakeChowdeck.tools.prepare_checkout = (args) =>
        args.payment_method === 'wallet' ? refused(WALLET_SHORT) : json(preparedCheckout(args));

      const fresh = await api(user).post(`/api/orders/quotes/${quoteId}/refresh`);

      expect(fresh.status).toBe(400);
      expect(fresh.body).toMatchObject({ code: 'wallet-short', shortfall: 180000 });
      const quote = await api(user).get(`/api/orders/quotes/${quoteId}`).expect(200);
      expect(quote.body.paymentOptions).toContainEqual(expect.objectContaining({ method: 'wallet', eligible: false }));
    });

    it('refuses a payment Chowdeck did not offer', async () => {
      const user = await connectedUser();
      const { quoteId } = await quoteAndAsk(user);

      const refused = await api(user).post(`/api/orders/quotes/${quoteId}/payment`, { method: 'card', paymentMethodId: 99 });
      expect(refused.status).toBe(400);
      expect(refused.body.code).toBe('payment-not-offered');
    });

    it('gets a new quote for the same cart, until the order is placed', async () => {
      const user = await connectedUser();
      const { quoteId, approvalId } = await quoteAndAsk(user);

      const fresh = await api(user).post(`/api/orders/quotes/${quoteId}/refresh`).expect(200);
      expect(new Date(fresh.body.expiresAt).getTime()).toBeGreaterThan(Date.now());
      expect(calls('prepare_checkout').at(-1)?.args).toMatchObject({ cart_id: ORDER_CART_ID, address_id: 501 });

      await confirm(user, approvalId);

      const closed = await api(user).post(`/api/orders/quotes/${quoteId}/refresh`);
      expect(closed.status).toBe(409);
      expect(closed.body.code).toBe('quote-closed');
    });

    it("keeps one user's quote from another", async () => {
      const owner = await connectedUser();
      const { quoteId } = await quoteAndAsk(owner);
      const other = await connectedUser('bayo@example.com');

      await api(other).get(`/api/orders/quotes/${quoteId}`).expect(404);
    });
  });

  describe('orders', () => {
    async function placedOrder(user: User) {
      const { approvalId } = await quoteAndAsk(user);
      await confirm(user, approvalId);
      const list = await api(user).get('/api/orders').expect(200);
      fakeChowdeck.toolCalls.length = 0;
      return list.body.orders[0].id as string;
    }

    it('refreshes only unfinished orders from the last six hours', async () => {
      const user = await connectedUser();
      const id = await placedOrder(user);

      fakeChowdeck.tools.get_order_status = () => json(orderStatus('success'));
      const first = await api(user).get('/api/orders').expect(200);
      expect(first.body.orders[0]).toMatchObject({ status: 'Delivered', finished: true });
      expect(calls('get_order_status')).toHaveLength(1);

      await api(user).get('/api/orders').expect(200);
      expect(calls('get_order_status')).toHaveLength(1);

      await getTestDatabase()
        .collection('orders')
        .updateOne(
          { _id: new Types.ObjectId(id) },
          { $set: { finished: false, placedAt: new Date(Date.now() - 7 * 60 * 60 * 1000) } },
        );
      await api(user).get('/api/orders').expect(200);
      expect(calls('get_order_status')).toHaveLength(1);
    });

    it('reads an old order saved without a step, or before success counted as finished, from its status', async () => {
      const user = await connectedUser();
      const id = await placedOrder(user);
      await getTestDatabase()
        .collection('orders')
        .updateOne(
          { _id: new Types.ObjectId(id) },
          { $set: { status: 'success', finished: false, placedAt: new Date(Date.now() - 7 * 60 * 60 * 1000) }, $unset: { step: '' } },
        );

      const list = await api(user).get('/api/orders').expect(200);
      expect(list.body.orders[0]).toMatchObject({ status: 'Delivered', step: 3, finished: true });
      expect(calls('get_order_status')).toHaveLength(0);
    });

    it("keeps the furthest step when Chowdeck's status is one no step knows, and finishes on success", async () => {
      const user = await connectedUser();
      await placedOrder(user);
      const listed = async (status: string) => {
        fakeChowdeck.tools.get_order_status = () => json(orderStatus(status));
        return (await api(user).get('/api/orders').expect(200)).body.orders[0];
      };

      expect(await listed('awaiting_pickup')).toMatchObject({ status: 'Ready for pickup', step: 1, finished: false });
      expect(await listed('in_transit')).toMatchObject({ status: 'Rider on the way', step: 2, finished: false });
      // A rider turning it down sends Chowdeck back to awaiting_pickup; an unseen code keeps the step too.
      expect(await listed('awaiting_pickup')).toMatchObject({ step: 2, finished: false });
      expect(await listed('rider_swapped')).toMatchObject({ status: 'Rider swapped', step: 2, finished: false });
      expect(await listed('success')).toMatchObject({ status: 'Delivered', step: 3, finished: true });
    });

    it("keeps the stored status when Chowdeck can't answer", async () => {
      const user = await connectedUser();
      await placedOrder(user);
      fakeChowdeck.mcpFailure = { status: 503 };

      const list = await api(user).get('/api/orders').expect(200);
      fakeChowdeck.mcpFailure = null;

      expect(list.body.orders[0]).toMatchObject({ status: 'Preparing', finished: false });
    });

    it('shows the order with its address and payment, live while unfinished and recent', async () => {
      const user = await connectedUser();
      const id = await placedOrder(user);

      const detail = await api(user).get(`/api/orders/${id}`).expect(200);

      expect(detail.body).toMatchObject({
        chowdeckOrderId: CHOWDECK_ORDER_ID,
        address: { label: '12 Admiralty Way, Lekki Phase 1' },
        payment: { label: 'Wallet' },
        live: true,
      });

      await getTestDatabase()
        .collection('orders')
        .updateOne({ _id: new Types.ObjectId(id) }, { $set: { placedAt: new Date(Date.now() - 7 * 60 * 60 * 1000) } });
      const old = await api(user).get(`/api/orders/${id}`).expect(200);
      expect(old.body).toMatchObject({ finished: false, live: false });
    });

    it("keeps one user's orders from another", async () => {
      const owner = await connectedUser();
      const id = await placedOrder(owner);
      const other = await connectedUser('bayo@example.com');

      await api(other).get(`/api/orders/${id}`).expect(404);
      const list = await api(other).get('/api/orders').expect(200);
      expect(list.body.orders).toEqual([]);
    });

    it("lists the user's unfinished orders for the agent", async () => {
      const user = await connectedUser();
      await placedOrder(user);

      fakeAnthropicApi.reply({ kind: 'stream', blocks: [{ type: 'text', text: 'On its way.' }] });
      await api(user)
        .post('/api/chat/turns', { message: { id: new Types.ObjectId().toHexString(), text: "Where's my food?" } })
        .expect(200);

      const system = fakeAnthropicApi.requests.at(-1)?.system?.map(({ text }) => text) ?? [];
      expect(system[2]).toContain(`"orderId":${CHOWDECK_ORDER_ID}`);
    });
  });
});
