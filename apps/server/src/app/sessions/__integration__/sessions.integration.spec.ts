import { INestApplication } from '@nestjs/common';
import { SESSION_LIMITS, type SessionMessage } from '@chowder/contracts';
import { Types } from 'mongoose';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import {
  fakeAnthropicApi,
  type AnthropicReply,
} from '../../../../test/integration/fake-anthropic-api';
import {
  AGENT_MODEL,
  COMPACTION_TRIGGER_TOKENS,
} from '../agent/agent.constants';
import { TurnLockReset } from '../turn-lock-reset';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';
import {
  deferred,
  findMessages,
  findSession,
  seedOnboarded,
  seedChat,
  seedMessages,
  findChat,
  setSession,
} from '../../../../test/integration/session-fixtures';

const FIRST_MESSAGE = 'Help me plan a launch for next week.';

const planInput = {
  weekOf: '2026-12-14',
  days: [
    {
      day: 'mon',
      meal: {
        title: 'Jollof rice and chicken',
        restaurant: 'Mama Put Lekki',
        price: 450000,
        vendorId: 77,
        itemId: 9001,
      },
    },
  ],
};

// A first turn that saves a meal plan, then says a line about it.
const planReplies = (): AnthropicReply[] => [
  {
    kind: 'stream',
    blocks: [
      { type: 'thinking', thinking: 'Planning the week.', signature: 'sig-1' },
      {
        type: 'tool_use',
        id: 'toolu_plan',
        name: 'save_meal_plan',
        input: planInput,
      },
    ],
    stopReason: 'tool_use',
    usage: {
      input_tokens: 3000,
      output_tokens: 500,
      cache_read_input_tokens: 1000,
      cache_creation_input_tokens: 2000,
    },
  },
  {
    kind: 'stream',
    blocks: [{ type: 'text', text: 'I saved your plan.' }],
    usage: {
      input_tokens: 3600,
      output_tokens: 50,
      cache_read_input_tokens: 2500,
    },
  },
];

// The reply's text as the client assembles it, since the stream sends it a word at a time.
const streamedText = (body: string) =>
  body
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map(
      (line) => JSON.parse(line.slice(6)) as { type: string; delta?: string },
    )
    .filter((chunk) => chunk.type === 'text-delta')
    .map((chunk) => chunk.delta)
    .join('');

// The provider adds a custom part per step; stored like every other part.
const withoutCustomParts = (parts: { type: string }[]) =>
  parts.filter(({ type }) => type !== 'custom');

const textReply = (text: string): AnthropicReply => ({
  kind: 'stream',
  blocks: [{ type: 'text', text }],
});

describe('Sessions (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const api = (
    method: 'get' | 'post' | 'patch',
    path: string,
    cookie: string[],
  ) =>
    request(app.getHttpServer())
      [method](`/api${path}`)
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie);

  const onboardedUser = async (email?: string) => {
    const user = await signUp(app, email ? { email } : {});
    await seedOnboarded(user.userId);

    return user;
  };

  // The user's chat holding the unanswered first message.
  const start = (userId: string, message = FIRST_MESSAGE) =>
    seedChat(userId, message);

  const turn = (cookie: string[], body: object = {}) =>
    api('post', '/chat/turns', cookie).send(body);

  const userMessageCount = async (id: string) =>
    (await findMessages(id)).filter(({ role }) => role === 'user').length;

  describe('one chat per user', () => {
    it('creates the chat on the first message and keeps using it', async () => {
      const { cookie, userId } = await onboardedUser();

      const empty = await api('get', '/chat', cookie);

      expect(empty.body).toEqual({
        id: null,
        status: 'ready',
        messages: [],
        hasEarlier: false,
        usage: {
          used: 0,
          limit: SESSION_LIMITS.userMessagesPerMonth,
          resetsAt: expect.any(String),
        },
      });

      fakeAnthropicApi.reply(textReply('Hello.'));

      const first = await turn(cookie, {
        message: { id: 'msg-1', text: `  ${FIRST_MESSAGE}  ` },
      });

      expect(first.status).toBe(200);

      fakeAnthropicApi.reply(textReply('Sure.'));
      await turn(cookie, { message: { id: 'msg-2', text: 'Thanks' } });

      const chats = await findChat(userId);
      expect(chats).toHaveLength(1);

      const chat = await api('get', '/chat', cookie);

      expect(chat.body).toMatchObject({
        id: chats[0]._id.toHexString(),
        status: 'ready',
        hasEarlier: false,
        usage: { used: 2 },
      });

      expect(
        chat.body.messages.map(({ id, role }: SessionMessage) => [role, id]),
      ).toEqual([
        ['user', 'msg-1'],
        ['assistant', expect.any(String)],
        ['user', 'msg-2'],
        ['assistant', expect.any(String)],
      ]);

      expect(chat.body.messages[0].parts).toEqual([
        { type: 'text', text: FIRST_MESSAGE },
      ]);
    });

    it('keeps two first messages sent at once to one chat', async () => {
      const { cookie, userId } = await onboardedUser();
      const gate = deferred();
      onTestFinished(() => gate.resolve());

      // The winner's reply is held, so the other message always meets it.
      fakeAnthropicApi.reply({
        kind: 'stream',
        blocks: [
          { type: 'text', text: 'First half. ' },
          { type: 'text', text: 'Second half.' },
        ],
        pauseAfterFirstBlock: gate.promise,
      });

      const sent = ['msg-a', 'msg-b'].map((id) =>
        turn(cookie, { message: { id, text: 'Hi' } }).then(
          (response) => response,
        ),
      );

      const refused = await Promise.race(sent);
      expect(refused.status).toBe(409);
      expect(refused.body.code).toBe('turn-running');

      gate.resolve();
      const statuses = (await Promise.all(sent)).map(({ status }) => status);

      expect(statuses.sort()).toEqual([200, 409]);
      expect(await findChat(userId)).toHaveLength(1);
    });

    it('refuses a second chat for the same user at the database', async () => {
      const { userId } = await onboardedUser();
      await start(userId);

      await expect(start(userId)).rejects.toThrow(/duplicate key/);
    });

    it.each([
      ['an empty message', { message: { id: 'msg-1', text: '   ' } }],
      [
        'a message over the cap',
        {
          message: {
            id: 'msg-1',
            text: 'x'.repeat(SESSION_LIMITS.turnMessageMaxLength + 1),
          },
        },
      ],
    ])('refuses %s with a 400', async (_case, body) => {
      const { cookie } = await onboardedUser();

      expect((await turn(cookie, body)).status).toBe(400);
    });

    it('refuses a turn without a message before the chat exists', async () => {
      const { cookie } = await onboardedUser();

      const refused = await turn(cookie);

      expect(refused.status).toBe(400);
      expect(refused.body.code).toBe('nothing-to-answer');
    });

    it('needs a profile', async () => {
      const { cookie } = await signUp(app);

      expect((await api('get', '/chat', cookie)).status).toBe(403);

      expect(
        (await turn(cookie, { message: { id: 'msg-1', text: 'Hi' } })).status,
      ).toBe(403);
    });
  });

  describe('paging', () => {
    const seeded = async (count: number) => {
      const user = await onboardedUser();
      const id = await start(user.userId);

      await getTestDatabase()
        .collection('messages')
        .deleteMany({ session: new Types.ObjectId(id) });

      await seedMessages(id, count, new Date('2026-12-01T00:00:00Z'));

      return user;
    };

    const ids = (messages: SessionMessage[]) => messages.map(({ id }) => id);

    const range = (from: number, to: number) =>
      Array.from({ length: to - from }, (_, index) => `msg-${from + index}`);

    it('returns the latest 30 messages, oldest first, with hasEarlier', async () => {
      const { cookie } = await seeded(35);

      const chat = await api('get', '/chat', cookie);

      expect(ids(chat.body.messages)).toEqual(range(5, 35));
      expect(chat.body.hasEarlier).toBe(true);
    });

    it('pages back from the oldest message shown until there are no more', async () => {
      const { cookie } = await seeded(35);

      const older = await api('get', '/chat/messages?before=msg-5', cookie);

      expect(older.status).toBe(200);
      expect(ids(older.body.messages)).toEqual(range(0, 5));
      expect(older.body.hasEarlier).toBe(false);

      const sized = await api(
        'get',
        '/chat/messages?before=msg-5&limit=2',
        cookie,
      );

      expect(ids(sized.body.messages)).toEqual(['msg-3', 'msg-4']);
      expect(sized.body.hasEarlier).toBe(true);
    });

    it('breaks ties on the stored time without skipping or repeating', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);

      await getTestDatabase()
        .collection('messages')
        .deleteMany({ session: new Types.ObjectId(id) });

      const at = new Date('2026-12-01T00:00:00Z');

      await getTestDatabase()
        .collection('messages')
        .insertMany(
          range(0, 4).map((uiId) => ({
            session: new Types.ObjectId(id),
            uiId,
            role: 'user',
            parts: [{ type: 'text', text: uiId }],
            usage: null,
            createdAt: at,
          })),
        );

      const page = await api(
        'get',
        '/chat/messages?before=msg-2&limit=10',
        cookie,
      );

      expect(ids(page.body.messages)).toEqual(['msg-0', 'msg-1']);
    });

    it.each([
      ['an unknown message', 'before=msg-404', 400],
      ['a limit over 100', 'before=msg-5&limit=101', 400],
      ['a missing before', 'limit=5', 400],
    ])('refuses %s', async (_case, query, status) => {
      const { cookie } = await seeded(10);

      expect((await api('get', `/chat/messages?${query}`, cookie)).status).toBe(
        status,
      );
    });

    it("never pages from another user's message", async () => {
      await seeded(10);
      const other = await onboardedUser('other@example.com');
      await start(other.userId);

      expect(
        (await api('get', '/chat/messages?before=msg-5', other.cookie)).status,
      ).toBe(400);

      // The user's own chat still pages from its own message.
      const own = await api(
        'get',
        '/chat/messages?before=msg-first',
        other.cookie,
      );

      expect(own.body).toEqual({ messages: [], hasEarlier: false });
    });

    it('returns 404 before the chat exists', async () => {
      const { cookie } = await onboardedUser();

      expect(
        (await api('get', '/chat/messages?before=msg-5', cookie)).status,
      ).toBe(404);
    });
  });

  describe('the monthly message limit', () => {
    it('refuses the 301st user message of the month with a 429', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);

      await getTestDatabase()
        .collection('messages')
        .deleteMany({ session: new Types.ObjectId(id) });

      const resetsAt = '2026-12-01T00:00:00.000Z';

      // Seconds into a new UTC month, so the boundary is what's tested.
      vi.useFakeTimers({
        toFake: ['Date'],
        now: new Date('2026-11-01T00:00:05Z'),
      });

      onTestFinished(() => {
        vi.useRealTimers();
      });

      // A user message and reply from the last seconds of the previous month,
      // which don't count, then 299 user messages this month.
      await seedMessages(id, 2, new Date('2026-10-31T23:59:58Z'));

      await getTestDatabase()
        .collection('messages')
        .insertMany(
          Array.from({ length: 299 }, (_, index) => ({
            session: new Types.ObjectId(id),
            uiId: `msg-month-${index}`,
            role: 'user',
            parts: [{ type: 'text', text: 'Hi' }],
            usage: null,
            createdAt: new Date('2026-11-01T00:00:00Z'),
          })),
        );

      fakeAnthropicApi.reply(textReply('Hello.'));

      const last = await turn(cookie, {
        message: { id: 'msg-300', text: 'One more' },
      });

      expect(last.status).toBe(200);

      const refused = await turn(cookie, {
        message: { id: 'msg-301', text: 'And another' },
      });

      expect(refused.status).toBe(429);

      expect(refused.body).toMatchObject({
        code: 'monthly-message-limit',
        used: 300,
        limit: 300,
        resetsAt,
      });

      expect(fakeAnthropicApi.requests).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
      expect(await userMessageCount(id)).toBe(301);

      const usage = await api('get', '/usage', cookie);

      expect(usage.body).toEqual({ used: 300, limit: 300, resetsAt });
    });
  });

  describe('turns', () => {
    it('streams the first turn, saves the plan with its display metadata and records usage', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply(...planReplies());

      const response = await turn(cookie);

      expect(response.status).toBe(200);
      expect(response.headers['content-type']).toContain('text/event-stream');
      expect(streamedText(response.text)).toContain('I saved your plan.');

      expect(await findSession(id)).toMatchObject({
        turnStartedAt: null,
      });

      const [, assistant] = await findMessages(id);

      expect(assistant.role).toBe('assistant');

      expect(assistant.usage).toEqual({
        model: AGENT_MODEL,
        // Input includes the cached tokens read and written.
        inputTokens: 12100,
        outputTokens: 550,
        cacheReadTokens: 3500,
        cacheWriteTokens: 2000,
      });

      const [plan] = await getTestDatabase()
        .collection('meal-plans')
        .find({ user: new Types.ObjectId(userId) })
        .toArray();

      expect(plan).toMatchObject({ weekOf: planInput.weekOf, total: 450000 });

      expect(withoutCustomParts(assistant.parts)).toEqual([
        { type: 'step-start' },
        expect.objectContaining({
          type: 'reasoning',
          text: 'Planning the week.',
          providerMetadata: { anthropic: { signature: 'sig-1' } },
        }),
        expect.objectContaining({
          type: 'tool-save_meal_plan',
          toolCallId: 'toolu_plan',
          state: 'output-available',
          input: planInput,
          toolMetadata: {
            icon: 'calendar',
            active: 'Saving your meal plan',
            done: 'Saved your meal plan',
            failed: "Couldn't save your meal plan",
          },
          output: {
            ok: true,
            plan: { weekOf: planInput.weekOf, total: 450000 },
          },
        }),
        { type: 'step-start' },
        expect.objectContaining({
          type: 'text',
          text: 'I saved your plan.',
        }),
      ]);
    });

    it('asks the agent model with medium effort, cached system messages, the tools and compaction', async () => {
      const { cookie, userId } = await onboardedUser();
      await start(userId);
      fakeAnthropicApi.reply(textReply('Hello.'));

      await turn(cookie);

      const [sent] = fakeAnthropicApi.requests;

      expect(sent.model).toBe(AGENT_MODEL);
      expect(sent.output_config?.effort).toBe('medium');
      expect(sent.system).toHaveLength(3);
      expect(sent.system?.[1].text).toContain('"Diet":["Halal"]');
      expect(sent.system?.[2].text).toContain('Chowdeck is not connected');

      // The connection can change between turns, so only the first two are cached.
      for (const block of sent.system?.slice(0, 2) ?? []) {
        expect(block.cache_control).toEqual({ type: 'ephemeral' });
      }

      expect(sent.system?.[2].cache_control).toBeUndefined();
      // The growing history is cached automatically, up to its last block.
      expect(sent.cache_control).toEqual({ type: 'ephemeral' });

      // Chowdeck's tools are offered even before connecting; they say so when called.
      expect(sent.tools?.map(({ name }) => name).sort()).toEqual([
        'create_cart',
        'get_cart',
        'get_order_status',
        'get_order_timeline',
        'get_restaurant_menu',
        'get_saved_addresses',
        'get_vendor_catalog',
        'get_voucher_balances',
        'place_order',
        'quote_order',
        'recommend_meals',
        'save_meal_plan',
        'search_products',
        'search_restaurants',
        'search_vendors',
        'show_chowdeck_connect',
        'update_cart',
      ]);

      // One call per step, so two orders come as two cards in turn.
      expect(sent.tool_choice).toEqual({ type: 'auto', disable_parallel_tool_use: true });

      expect(sent.context_management?.edits).toEqual([
        expect.objectContaining({
          type: 'compact_20260112',
          trigger: { type: 'input_tokens', value: COMPACTION_TRIGGER_TOKENS },
        }),
      ]);

      expect(fakeAnthropicApi.betas[0]).toContain('compact-2026-01-12');

      // Thinking saved under an earlier prompt or tool list is left out, not rejected.
      expect(sent.thinking).toEqual({
        type: 'adaptive',
        block_binding: { prefix_mismatch_behavior: 'drop_block' },
      });
      expect(fakeAnthropicApi.betas[0]).toContain(
        'thinking-binding-controls-2026-08-01',
      );
    });

    it('resends the stored history unchanged on the next turn', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply(...planReplies());
      await turn(cookie);

      fakeAnthropicApi.reply(textReply('Sure.'));

      const next = await turn(cookie, {
        message: { id: 'msg-user-2', text: 'Thanks' },
      });

      expect(next.status).toBe(200);

      const sent = fakeAnthropicApi.requests[2];

      expect(sent.messages.map(({ role }) => role)).toEqual([
        'user',
        'assistant',
        'user',
        'assistant',
        'user',
      ]);

      expect(sent.messages[1].content).toEqual([
        {
          type: 'thinking',
          thinking: 'Planning the week.',
          signature: 'sig-1',
        },
        expect.objectContaining({
          type: 'tool_use',
          id: 'toolu_plan',
          name: 'save_meal_plan',
          input: planInput,
        }),
      ]);

      expect(sent.messages[2].content).toEqual([
        expect.objectContaining({
          type: 'tool_result',
          tool_use_id: 'toolu_plan',
        }),
      ]);

      // The agent reads back the saved plan's week.
      expect(JSON.stringify(sent.messages[2].content)).toContain(
        String.raw`\"weekOf\":\"2026-12-14\"`,
      );

      expect(sent.messages[4].content).toEqual([
        expect.objectContaining({ type: 'text', text: 'Thanks' }),
      ]);

      const messages = await findMessages(id);

      expect(messages.map(({ role, uiId }) => [role, uiId])).toEqual([
        ['user', expect.any(String)],
        ['assistant', expect.any(String)],
        ['user', 'msg-user-2'],
        ['assistant', expect.any(String)],
      ]);

      expect(await userMessageCount(id)).toBe(2);
    });

    it('stores compaction blocks, starts each history at the latest one and hides them from the chat', async () => {
      const { cookie, userId } = await onboardedUser();
      await start(userId);

      const compacting = (summary: string, text: string): AnthropicReply => ({
        kind: 'stream',
        blocks: [
          {
            type: 'compaction',
            content: summary,
            signature: `sig-${summary}`,
          },
          { type: 'text', text },
        ],
      });

      fakeAnthropicApi.reply(compacting('First summary.', 'Done.'));
      await turn(cookie);

      fakeAnthropicApi.reply(textReply('Fine.'));
      await turn(cookie, { message: { id: 'msg-2', text: 'Second' } });

      fakeAnthropicApi.reply(compacting('Second summary.', 'Done again.'));
      await turn(cookie, { message: { id: 'msg-3', text: 'Third' } });

      fakeAnthropicApi.reply(textReply('Again.'));
      await turn(cookie, { message: { id: 'msg-4', text: 'Fourth' } });

      const second = fakeAnthropicApi.requests[1];
      const last = fakeAnthropicApi.requests[3];

      // Opens on the user message the compaction answered; the API drops it.
      expect(second.messages.map(({ role }) => role)).toEqual([
        'user',
        'assistant',
        'user',
      ]);

      // Nothing before the latest compaction's turn is sent again.
      expect(last.messages.map(({ role }) => role)).toEqual([
        'user',
        'assistant',
        'user',
      ]);

      expect(last.messages[0].content).toEqual([
        expect.objectContaining({ type: 'text', text: 'Third' }),
      ]);

      expect(last.messages[1].content).toEqual([
        expect.objectContaining({
          type: 'compaction',
          content: 'Second summary.',
          signature: 'sig-Second summary.',
        }),
        expect.objectContaining({ type: 'text', text: 'Done again.' }),
      ]);

      const chat = await api('get', '/chat', cookie);
      const assistantParts = chat.body.messages[1].parts;

      expect(withoutCustomParts(assistantParts)).toEqual([
        { type: 'step-start' },
        expect.objectContaining({ type: 'text', text: 'Done.' }),
      ]);

      expect(chat.body.messages[1]).not.toHaveProperty('usage');
    });

    it('runs one of two overlapping turns and refuses the other with a 409', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      const gate = deferred();

      fakeAnthropicApi.reply({
        kind: 'stream',
        blocks: [
          { type: 'text', text: 'First half. ' },
          { type: 'text', text: 'Second half.' },
        ],
        pauseAfterFirstBlock: gate.promise,
      });

      const first = turn(cookie).then((response) => response);

      await vi.waitFor(
        async () => expect((await findSession(id))?.turnStartedAt).toBeTruthy(),
        { timeout: 5_000, interval: 20 },
      );

      const second = await turn(cookie, {
        message: { id: 'msg-2', text: 'Hello?' },
      });

      expect(second.status).toBe(409);
      expect(second.body.code).toBe('turn-running');

      const chat = await api('get', '/chat', cookie);
      expect(chat.body.status).toBe('working');

      gate.resolve();

      expect((await first).status).toBe(200);
      expect(fakeAnthropicApi.requests).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
      // The refused message was never stored or counted.
      expect(await findMessages(id)).toHaveLength(2);
      expect(await userMessageCount(id)).toBe(1);
    });

    it('clears every turn lock when the server starts', async () => {
      const { userId } = await onboardedUser();
      const id = await start(userId);
      await setSession(id, { turnStartedAt: new Date() });

      await app.get(TurnLockReset).onApplicationBootstrap();

      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('refuses a turn without a message once everything is answered', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie);

      const refused = await turn(cookie);

      expect(refused.status).toBe(400);
      expect(refused.body.code).toBe('nothing-to-answer');
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('saves nothing and releases the lock when Claude fails', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply({ kind: 'error', status: 400 });

      const response = await turn(cookie);

      expect(response.status).toBe(200);
      expect(response.text).toContain('Something went wrong');
      expect(await findMessages(id)).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('drops a reply that fails after a tool step and releases the lock', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      const [toolStep] = planReplies();
      fakeAnthropicApi.reply(toolStep, { kind: 'error', status: 400 });

      const response = await turn(cookie);

      expect(response.text).toContain('Something went wrong');
      expect(await findMessages(id)).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    const declined: AnthropicReply = {
      kind: 'stream',
      blocks: [],
      stopReason: 'refusal',
      usage: { input_tokens: 3000, output_tokens: 0 },
    };

    it('stores nothing from an empty reply and fails the turn so it can be retried', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply({ kind: 'stream', blocks: [] });

      const response = await turn(cookie);

      expect(response.status).toBe(200);
      expect(response.text).toContain('"type":"error"');
      expect(response.text).toContain('Something went wrong');
      expect(await findMessages(id)).toHaveLength(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();

      fakeAnthropicApi.reply(textReply('Here is your plan.'));
      const retried = await turn(cookie);

      expect(streamedText(retried.text)).toContain('Here is your plan.');
      expect(await findMessages(id)).toHaveLength(2);
    });

    it('takes back a declined message so the next one is answered', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie);

      fakeAnthropicApi.reply(declined);

      const response = await turn(cookie, {
        message: { id: 'msg-declined', text: 'Something declined' },
      });

      expect(response.status).toBe(200);
      expect(response.text).toContain('"errorText":"reply-declined"');
      expect((await findMessages(id)).map(({ uiId }) => uiId)).not.toContain(
        'msg-declined',
      );
      expect(await findMessages(id)).toHaveLength(2);
      expect(await userMessageCount(id)).toBe(1);
      expect((await findSession(id))?.turnStartedAt).toBeNull();

      fakeAnthropicApi.reply(textReply('Sure.'));

      const next = await turn(cookie, {
        message: { id: 'msg-next', text: 'Thanks' },
      });

      expect(streamedText(next.text)).toContain('Sure.');

      const sent = fakeAnthropicApi.requests.at(-1);

      expect(JSON.stringify(sent?.messages)).not.toContain(
        'Something declined',
      );
    });

    it('takes back a declined first message too, leaving the chat empty', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply(declined);

      const response = await turn(cookie);

      expect(response.text).toContain('"errorText":"reply-declined"');
      expect(await findMessages(id)).toHaveLength(0);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('keeps a reply declined after a tool step, so history matches what the tool saved', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie);

      const [toolStep] = planReplies();
      fakeAnthropicApi.reply(toolStep, declined);

      const response = await turn(cookie, {
        message: { id: 'msg-plan', text: 'Save my plan' },
      });

      expect(response.text).not.toContain('"type":"error"');
      const messages = await findMessages(id);
      expect(messages.map(({ uiId }) => uiId)).toContain('msg-plan');
      expect(messages).toHaveLength(4);
      expect(await userMessageCount(id)).toBe(2);
      expect((await findSession(id))?.turnStartedAt).toBeNull();
    });

    it('stores and counts a resent message only once', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      fakeAnthropicApi.reply(textReply('Hello.'));
      await turn(cookie);

      const message = { id: 'msg-user-2', text: 'Thanks' };
      fakeAnthropicApi.reply(textReply('Sure.'));
      await turn(cookie, { message });

      const resent = await turn(cookie, { message });

      expect(resent.status).toBe(400);
      expect(resent.body.code).toBe('nothing-to-answer');
      expect(await findMessages(id)).toHaveLength(4);
      expect(await userMessageCount(id)).toBe(2);
    });

    it('still saves the reply when the client disconnects mid-turn', async () => {
      const { cookie, userId } = await onboardedUser();
      const id = await start(userId);
      const gate = deferred();

      fakeAnthropicApi.reply({
        kind: 'stream',
        blocks: [
          { type: 'text', text: 'Before the drop. ' },
          { type: 'text', text: 'After the drop.' },
        ],
        pauseAfterFirstBlock: gate.promise,
      });

      const server = app.getHttpServer();

      if (!server.listening)
        await new Promise((done) => server.listen(0, done));

      const { port } = server.address() as { port: number };
      const controller = new AbortController();

      const response = await fetch(`http://127.0.0.1:${port}/api/chat/turns`, {
        method: 'POST',
        headers: {
          Origin: TEST_ORIGIN,
          Cookie: cookie.join('; '),
          'Content-Type': 'application/json',
        },
        body: '{}',
        signal: controller.signal,
      });

      const reader = response.body!.getReader();
      await reader.read();
      controller.abort();

      gate.resolve();

      await vi.waitFor(
        async () => {
          const messages = await findMessages(id);
          expect(messages).toHaveLength(2);

          expect(messages[1].parts).toContainEqual(
            expect.objectContaining({ type: 'text', text: 'After the drop.' }),
          );

          expect((await findSession(id))?.turnStartedAt).toBeNull();
        },
        { timeout: 5_000, interval: 20 },
      );
    });

    describe('stopping a turn', () => {
      const stop = (cookie: string[], messageId: string) =>
        api('post', '/chat/turns/stop', cookie).send({ messageId });

      const firstMessageId = async (id: string) =>
        (await findMessages(id))[0].uiId as string;

      const waitForTurn = (id: string) =>
        vi.waitFor(
          async () =>
            expect((await findSession(id))?.turnStartedAt).toBeTruthy(),
          { timeout: 5_000, interval: 20 },
        );

      it('stores none of a stopped reply, keeps a saved plan and releases the lock', async () => {
        const { cookie, userId } = await onboardedUser();
        const id = await start(userId);
        const [toolStep] = planReplies();
        // Held open after its first block until the test ends.
        const never = deferred();
        onTestFinished(() => never.resolve());

        fakeAnthropicApi.reply(toolStep, {
          kind: 'stream',
          blocks: [
            { type: 'text', text: 'Partly written. ' },
            { type: 'text', text: 'Never sent.' },
          ],
          pauseAfterFirstBlock: never.promise,
        });

        const running = turn(cookie).then((response) => response);

        await vi.waitFor(
          () => expect(fakeAnthropicApi.requests).toHaveLength(2),
          { timeout: 5_000, interval: 20 },
        );

        const stopped = await stop(cookie, await firstMessageId(id));

        expect(stopped.status).toBe(204);
        expect((await running).status).toBe(200);
        // The held second request to Claude was cancelled.
        expect(fakeAnthropicApi.cancelled.has(1)).toBe(true);
        // The lock is released by the time the stop is answered.
        expect((await findSession(id))?.turnStartedAt).toBeNull();
        expect(await findMessages(id)).toHaveLength(1);

        expect(
          await getTestDatabase()
            .collection('meal-plans')
            .countDocuments({ user: new Types.ObjectId(userId) }),
        ).toBe(1);

        // Retry answers the same message without counting it again.
        fakeAnthropicApi.reply(textReply('Here it is.'));
        const retried = await turn(cookie);

        expect(retried.status).toBe(200);
        expect(await findMessages(id)).toHaveLength(2);
        expect(await userMessageCount(id)).toBe(1);
      });

      it('answers a stop with no turn running', async () => {
        const { cookie, userId } = await onboardedUser();
        const id = await start(userId);

        const stopped = await stop(cookie, await firstMessageId(id));

        expect(stopped.status).toBe(204);
      });

      it('leaves a turn answering another message running', async () => {
        const { cookie, userId } = await onboardedUser();
        const id = await start(userId);
        const gate = deferred();
        onTestFinished(() => gate.resolve());

        fakeAnthropicApi.reply({
          kind: 'stream',
          blocks: [
            { type: 'text', text: 'First half. ' },
            { type: 'text', text: 'Second half.' },
          ],
          pauseAfterFirstBlock: gate.promise,
        });

        const running = turn(cookie).then((response) => response);
        await waitForTurn(id);

        const stopped = await stop(cookie, 'msg-earlier');

        expect(stopped.status).toBe(204);
        gate.resolve();
        await running;
        expect(await findMessages(id)).toHaveLength(2);
      });

      it("never stops another user's turn", async () => {
        const { cookie, userId } = await onboardedUser();
        const id = await start(userId);
        const other = await onboardedUser('other@example.com');
        const gate = deferred();
        onTestFinished(() => gate.resolve());

        fakeAnthropicApi.reply({
          kind: 'stream',
          blocks: [
            { type: 'text', text: 'First half. ' },
            { type: 'text', text: 'Second half.' },
          ],
          pauseAfterFirstBlock: gate.promise,
        });

        const running = turn(cookie).then((response) => response);
        await waitForTurn(id);

        const refused = await stop(other.cookie, await firstMessageId(id));

        expect(refused.status).toBe(404);
        gate.resolve();
        await running;
        expect(await findMessages(id)).toHaveLength(2);
      });
    });
  });
});
