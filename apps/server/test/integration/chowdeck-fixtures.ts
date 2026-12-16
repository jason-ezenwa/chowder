import type { INestApplication } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import { TEST_ORIGIN } from '../../src/lib/__integration__/sign-up.fixture';
import { getTestDatabase } from './database';
import { fakeChowdeck } from './fake-chowdeck';

// The whole Chowdeck sign-in, as the web app drives it, then a default address.
export async function connectChowdeck(
  app: INestApplication,
  cookie: string[],
  userId: string,
): Promise<void> {
  const send = (path: string, body: object) =>
    request(app.getHttpServer())
      .post(path)
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie)
      .send(body)
      .expect(200);

  const started = await send('/api/chowdeck/connect', { returnTo: '/chat' });
  const { code, state } = fakeChowdeck.approve(started.body.authorizationUrl);
  await send('/api/chowdeck/callback', { code, state });

  await setConnection(userId, {
    defaultAddress: { id: 501, label: '12 Admiralty Way, Lekki Phase 1' },
  });
}

export function setConnection(userId: string, fields: Record<string, unknown>) {
  return getTestDatabase()
    .collection('chowdeck-connections')
    .updateOne({ user: new Types.ObjectId(userId) }, { $set: fields });
}

export function findConnection(userId: string) {
  return getTestDatabase()
    .collection('chowdeck-connections')
    .findOne({ user: new Types.ObjectId(userId) });
}
