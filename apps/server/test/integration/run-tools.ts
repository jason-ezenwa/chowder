import type { INestApplication } from '@nestjs/common';
import { Types } from 'mongoose';
import request from 'supertest';
import { expect } from 'vitest';
import { TEST_ORIGIN } from '../../src/lib/__integration__/sign-up.fixture';
import { fakeAnthropicApi } from './fake-anthropic-api';

export type ToolCall = { name: string; input: object };

// One turn in the user's chat where Claude calls the given tools, then says a
// line, unless the tools end the turn.
export async function runTools(
  app: INestApplication,
  cookie: string[],
  calls: ToolCall[],
  { endsTurn = false }: { endsTurn?: boolean } = {},
): Promise<void> {
  fakeAnthropicApi.reply({
    kind: 'stream',
    blocks: calls.map(({ name, input }, index) => ({
      type: 'tool_use',
      id: `toolu_${index}`,
      name,
      input,
    })),
    stopReason: 'tool_use',
  });

  if (!endsTurn) {
    fakeAnthropicApi.reply({
      kind: 'stream',
      blocks: [{ type: 'text', text: 'Done.' }],
    });
  }

  const response = await request(app.getHttpServer())
    .post('/api/chat/turns')
    .set('Origin', TEST_ORIGIN)
    .set('Cookie', cookie)
    .send({ message: { id: new Types.ObjectId().toHexString(), text: 'Go.' } });

  expect(response.status).toBe(200);
}
