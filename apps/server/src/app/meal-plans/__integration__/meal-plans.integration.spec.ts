import { INestApplication } from '@nestjs/common';
import type { Meal } from '@chowder/contracts';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { fakeAnthropicApi } from '../../../../test/integration/fake-anthropic-api';
import { getTestDatabase } from '../../../../test/integration/database';
import { runTools } from '../../../../test/integration/run-tools';
import {
  findChat,
  findMessages,
  seedOnboarded,
} from '../../../../test/integration/session-fixtures';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';

const jollof: Meal = {
  title: 'Jollof rice and chicken',
  restaurant: 'Mama Put Lekki',
  price: 450000,
  image: 'https://files.chowdeck.com/images/2026/2026-12-01/1.jpg',
  vendorId: 77,
  itemId: 9001,
};

const amala: Meal = {
  title: 'Amala and ewedu',
  restaurant: 'Iya Basira',
  price: 300000,
  vendorId: 78,
  itemId: 9101,
};

describe('Meal plans and recommendations (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  async function onboardedUser(email?: string) {
    const user = await signUp(app, email ? { email } : {});
    await seedOnboarded(user.userId);
    return user;
  }

  const currentPlan = (cookie: string[]) =>
    request(app.getHttpServer())
      .get('/api/meal-plans/current')
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie);

  async function lastToolPart(userId: string) {
    const [chat] = await findChat(userId);
    const messages = await findMessages(chat._id.toHexString());
    const reply = messages.findLast(({ role }) => role === 'assistant');

    return (reply?.parts ?? [])
      .filter(({ type }: { type: string }) => type.startsWith('tool-'))
      .at(-1);
  }

  it('has no plan until the agent saves one', async () => {
    const { cookie } = await onboardedUser();

    const response = await currentPlan(cookie).expect(200);

    expect(response.body).toEqual({ plan: null });
  });

  it('needs a profile', async () => {
    const { cookie } = await signUp(app);

    await currentPlan(cookie).expect(403);
  });

  it('saves a plan in week order with its total, and replaces it on the next save', async () => {
    const { cookie, userId } = await onboardedUser();

    await runTools(app, cookie, [
      {
        name: 'save_meal_plan',
        input: {
          weekOf: '2026-12-14',
          days: [
            { day: 'tue', meal: amala },
            { day: 'mon', meal: jollof },
            { day: 'wed', meal: jollof },
          ],
        },
      },
    ]);

    expect(await lastToolPart(userId)).toMatchObject({
      type: 'tool-save_meal_plan',
      output: { ok: true, plan: { weekOf: '2026-12-14', total: 1200000 } },
      toolMetadata: { icon: 'calendar', done: 'Saved your meal plan' },
    });

    const saved = await currentPlan(cookie).expect(200);

    expect(saved.body.plan).toMatchObject({
      weekOf: '2026-12-14',
      total: 1200000,
      currency: 'NGN',
      days: [
        { day: 'mon', meal: jollof },
        { day: 'tue', meal: amala },
        { day: 'wed', meal: jollof },
      ],
    });

    await runTools(app, cookie, [
      {
        name: 'save_meal_plan',
        input: { weekOf: '2026-12-21', days: [{ day: 'fri', meal: amala }] },
      },
    ]);

    const replaced = await currentPlan(cookie).expect(200);

    expect(replaced.body.plan).toMatchObject({
      weekOf: '2026-12-21',
      total: 300000,
      days: [{ day: 'fri', meal: amala }],
    });

    expect(
      await getTestDatabase().collection('meal-plans').countDocuments(),
    ).toBe(1);
  });

  it('refuses a week that does not start on a Monday, or a day given twice', async () => {
    const { cookie, userId } = await onboardedUser();

    for (const input of [
      { weekOf: '2026-12-15', days: [{ day: 'mon', meal: jollof }] },
      {
        weekOf: '2026-12-14',
        days: [
          { day: 'mon', meal: jollof },
          { day: 'mon', meal: amala },
        ],
      },
    ]) {
      await runTools(app, cookie, [{ name: 'save_meal_plan', input }]);

      expect(await lastToolPart(userId)).toMatchObject({
        state: 'output-error',
      });
    }

    const response = await currentPlan(cookie).expect(200);
    expect(response.body).toEqual({ plan: null });
  });

  it("keeps each user's plan to themselves", async () => {
    const ada = await onboardedUser();
    const bola = await onboardedUser('bola@example.com');

    await runTools(app, ada.cookie, [
      {
        name: 'save_meal_plan',
        input: { weekOf: '2026-12-14', days: [{ day: 'mon', meal: jollof }] },
      },
    ]);

    const response = await currentPlan(bola.cookie).expect(200);
    expect(response.body).toEqual({ plan: null });
  });

  it('shows recommended dishes, and needs at least one', async () => {
    const { cookie, userId } = await onboardedUser();

    await runTools(
      app,
      cookie,
      [{ name: 'recommend_meals', input: { meals: [jollof, amala] } }],
      { endsTurn: true },
    );

    expect(await lastToolPart(userId)).toMatchObject({
      type: 'tool-recommend_meals',
      input: { meals: [jollof, amala] },
      output: { ok: true },
      toolMetadata: { icon: 'bowl' },
    });

    await runTools(app, cookie, [
      { name: 'recommend_meals', input: { meals: [] } },
    ]);

    expect(await lastToolPart(userId)).toMatchObject({
      type: 'tool-recommend_meals',
      state: 'output-error',
    });
  });

  it('ends the turn at the recommendation card, with no text after it', async () => {
    const { cookie, userId } = await onboardedUser();

    // runTools queues a closing line too; the turn never asks for it.
    await runTools(app, cookie, [
      { name: 'recommend_meals', input: { meals: [jollof] } },
    ]);

    expect(fakeAnthropicApi.requests).toHaveLength(1);

    const [chat] = await findChat(userId);
    const messages = await findMessages(chat._id.toHexString());
    const reply = messages.findLast(({ role }) => role === 'assistant');

    expect(reply?.parts.at(-1)).toMatchObject({
      type: 'tool-recommend_meals',
      output: { ok: true },
    });
  });
});
