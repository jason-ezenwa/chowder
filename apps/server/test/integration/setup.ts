import { afterAll, afterEach, beforeAll } from 'vitest';
import {
  clearTestDatabase,
  connectTestDatabase,
  disconnectTestDatabase,
} from './database';
import { fakeAnthropicApi } from './fake-anthropic-api';
import { fakeChowdeck } from './fake-chowdeck';
import { fakeR2 } from './fake-r2';
import { fakeResend } from './fake-resend';
import { listenToNetwork, mswServer } from './msw-server';

// Every test starts from an empty database, which also wipes anything seeded
// in a spec's beforeAll, so seed in beforeEach instead.
beforeAll(async () => {
  listenToNetwork();
  await connectTestDatabase();
});

afterEach(async () => {
  mswServer.resetHandlers();
  fakeAnthropicApi.reset();
  fakeR2.reset();
  fakeResend.reset();
  fakeChowdeck.reset();
  await clearTestDatabase();
});

afterAll(async () => {
  mswServer.close();
  await disconnectTestDatabase();
});
