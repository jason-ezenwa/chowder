import { Controller, Get, INestApplication, UseGuards } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';
import { ProfileGateModule } from '../profile-gate.module';
import { RequireProfileGuard } from '../require-profile.guard';

@Controller('test-profile-gate')
@UseGuards(RequireProfileGuard)
class ProfileGatedController {
  @Get()
  get() {
    return { ok: true };
  }
}

const tastes = {
  diets: ['halal'],
  leaveOut: ['pork', 'okra'],
  usualSpend: '5k',
};

describe('Profile (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({
      controllers: [ProfileGatedController],
      imports: [ProfileGateModule],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const withSession = (req: request.Test, cookie?: string[]) => {
    req.set('Origin', TEST_ORIGIN);
    if (cookie) req.set('Cookie', cookie);

    return req;
  };

  const createProfile = (cookie: string[] | undefined, body: object) =>
    withSession(request(app.getHttpServer()).post('/api/profiles'), cookie).send(
      body,
    );

  const getMe = (cookie?: string[]) =>
    withSession(request(app.getHttpServer()).get('/api/profiles/me'), cookie);

  const updateMe = (cookie: string[] | undefined, body: object) =>
    withSession(
      request(app.getHttpServer()).patch('/api/profiles/me'),
      cookie,
    ).send(body);

  const getGated = (cookie: string[]) =>
    withSession(request(app.getHttpServer()).get('/api/test-profile-gate'), cookie);

  const countProfiles = () =>
    getTestDatabase().collection('profiles').countDocuments();

  describe('POST /api/profiles', () => {
    it('creates the profile from the tastes', async () => {
      const { cookie } = await signUp(app);

      expect((await getMe(cookie)).status).toBe(404);

      const created = await createProfile(cookie, tastes);

      expect(created.status).toBe(201);

      expect(created.body).toEqual({
        id: expect.any(String),
        ...tastes,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('refuses a second profile with 409', async () => {
      const { cookie } = await signUp(app);

      await createProfile(cookie, tastes).expect(201);

      const response = await createProfile(cookie, {
        diets: [],
        leaveOut: [],
        usualSpend: 'any',
      });

      expect(response.status).toBe(409);
      expect(await countProfiles()).toBe(1);
      expect((await getMe(cookie)).body).toMatchObject(tastes);
    });

    it('creates one profile from concurrent submits', async () => {
      const { cookie } = await signUp(app);

      const responses = await Promise.all([
        createProfile(cookie, tastes),
        createProfile(cookie, tastes),
      ]);

      expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(await countProfiles()).toBe(1);
    });

    it.each([
      ['an unknown diet', { ...tastes, diets: ['keto'] }],
      ['a diet twice', { ...tastes, diets: ['halal', 'halal'] }],
      ['an unknown leave-out', { ...tastes, leaveOut: ['garlic'] }],
      ['an unknown usual spend', { ...tastes, usualSpend: '20k' }],
      ['no usual spend', { diets: tastes.diets, leaveOut: tastes.leaveOut }],
      ['no leave-out list', { diets: tastes.diets, usualSpend: '5k' }],
      ['an unknown field', { ...tastes, answers: {} }],
    ])('refuses %s with 400 and creates nothing', async (_, body) => {
      const { cookie } = await signUp(app);

      const response = await createProfile(cookie, body);

      expect(response.status).toBe(400);
      expect(await countProfiles()).toBe(0);
    });
  });

  describe('GET /api/profiles/me', () => {
    it("returns the user's profile", async () => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, tastes);

      const response = await getMe(cookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(created.body);
    });

    it('returns 404 without a profile', async () => {
      const { cookie } = await signUp(app);

      expect((await getMe(cookie)).status).toBe(404);
    });
  });

  describe('PATCH /api/profiles/me', () => {
    it('changes only the diet', async () => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, tastes);

      const response = await updateMe(cookie, { diets: ['vegetarian'] });

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        ...created.body,
        diets: ['vegetarian'],
        updatedAt: expect.any(String),
      });

      expect((await getMe(cookie)).body).toEqual(response.body);
    });

    it('clears the diet and leave-out list with empty lists', async () => {
      const { cookie } = await signUp(app);
      await createProfile(cookie, tastes);

      const response = await updateMe(cookie, { diets: [], leaveOut: [] });

      expect(response.status).toBe(200);

      expect(response.body).toMatchObject({
        diets: [],
        leaveOut: [],
        usualSpend: tastes.usualSpend,
      });
    });

    it('changes every taste and moves updatedAt on', async () => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, tastes);
      const longAgo = new Date('2026-01-01T00:00:00.000Z');

      await getTestDatabase()
        .collection('profiles')
        .updateOne(
          { _id: new Types.ObjectId(created.body.id) },
          { $set: { updatedAt: longAgo } },
        );

      const response = await updateMe(cookie, {
        diets: ['pescatarian'],
        leaveOut: ['peanuts'],
        usualSpend: '8k',
      });

      expect(response.status).toBe(200);

      expect(response.body).toMatchObject({
        id: created.body.id,
        diets: ['pescatarian'],
        leaveOut: ['peanuts'],
        usualSpend: '8k',
        createdAt: created.body.createdAt,
      });

      expect(Date.parse(response.body.updatedAt)).toBeGreaterThan(
        longAgo.getTime(),
      );

      expect((await getMe(cookie)).body).toEqual(response.body);
    });

    it('returns 404 without a profile and creates none', async () => {
      const { cookie } = await signUp(app);

      const response = await updateMe(cookie, { usualSpend: '3k' });

      expect(response.status).toBe(404);
      expect(await countProfiles()).toBe(0);
    });

    it.each([
      ['an empty body', {}],
      ['an unknown diet', { diets: ['keto'] }],
      ['a leave-out twice', { leaveOut: ['okra', 'okra'] }],
      ['an unknown usual spend', { usualSpend: '20k' }],
      ['a null usual spend', { usualSpend: null }],
      ['an unknown field', { usualSpend: '3k', name: 'Someone Else' }],
    ])('refuses %s with 400 and changes nothing', async (_, body) => {
      const { cookie } = await signUp(app);
      const created = await createProfile(cookie, tastes);

      const response = await updateMe(cookie, body);

      expect(response.status).toBe(400);
      expect((await getMe(cookie)).body).toEqual(created.body);
    });
  });

  describe('without a session', () => {
    it('refuses every endpoint with 401', async () => {
      expect((await getMe()).status).toBe(401);
      expect((await createProfile(undefined, tastes)).status).toBe(401);
      expect((await updateMe(undefined, { usualSpend: '3k' })).status).toBe(
        401,
      );
    });
  });

  describe('RequireProfileGuard', () => {
    it('refuses a user without a profile with 403', async () => {
      const { cookie } = await signUp(app);

      expect((await getGated(cookie)).status).toBe(403);
    });

    it('lets a user with a profile through', async () => {
      const { cookie } = await signUp(app);

      await createProfile(cookie, tastes).expect(201);

      const response = await getGated(cookie);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ ok: true });
    });
  });
});
