import { INestApplication } from '@nestjs/common';
import {
  DOCUMENT_NAME_MAX_LENGTH,
  NOTE_BODY_MAX_LENGTH,
  type NoteInput,
} from '@chowder/contracts';
import { Types } from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp } from '../../../../test/integration/create-test-app';
import { getTestDatabase } from '../../../../test/integration/database';
import {
  fakeAnthropicApi,
  type SentBlock,
} from '../../../../test/integration/fake-anthropic-api';
import {
  signUp,
  TEST_ORIGIN,
} from '../../../lib/__integration__/sign-up.fixture';
import {
  runTools as runToolsIn,
  type ToolCall,
} from '../../../../test/integration/run-tools';
import { seedOnboarded } from '../../../../test/integration/session-fixtures';

const note: NoteInput = {
  name: 'Launch plan',
  body: '## Monday\n\n- Draft the post\n- Book the review',
};

// Parts of a stored tool call the specs read.
type StoredToolPart = { type: string; state: string; output?: unknown };

describe('Documents (integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string, cookie: string[]) =>
    request(app.getHttpServer())
      .get(`/api${path}`)
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie);

  const onboardedUser = async (email?: string) => {
    const user = await signUp(app, email ? { email } : {});
    await seedOnboarded(user.userId);

    return user;
  };

  // The user's chat, started by a turn that saves nothing.
  const startSession = async (cookie: string[]) => {
    fakeAnthropicApi.reply({
      kind: 'stream',
      blocks: [{ type: 'text', text: 'Hello.' }],
    });

    await request(app.getHttpServer())
      .post('/api/chat/turns')
      .set('Origin', TEST_ORIGIN)
      .set('Cookie', cookie)
      .send({ message: { id: 'msg-first', text: 'Help me plan a launch.' } });

    return (await get('/chat', cookie)).body.id as string;
  };

  const runTools = (cookie: string[], calls: ToolCall[]) =>
    runToolsIn(app, cookie, calls);

  // The tool results the app sent back to Claude after the latest tool step.
  const lastToolResults = () => {
    const sent = fakeAnthropicApi.requests.at(-1)!;

    return sent.messages
      .at(-1)!
      .content.filter(
        (block): block is Extract<SentBlock, { type: 'tool_result' }> =>
          block.type === 'tool_result',
      );
  };

  const lastToolParts = async (sessionId: string) => {
    const [assistant] = await getTestDatabase()
      .collection('messages')
      .find({ session: new Types.ObjectId(sessionId), role: 'assistant' })
      .sort({ createdAt: -1, _id: -1 })
      .limit(1)
      .toArray();

    return (assistant.parts as StoredToolPart[]).filter(({ type }) =>
      type.startsWith('tool-'),
    );
  };

  const notes = (sessionId: string) =>
    getTestDatabase()
      .collection('notes')
      .find({ session: new Types.ObjectId(sessionId) })
      .sort({ createdAt: 1, _id: 1 })
      .toArray();

  const saveNote = async (
    cookie: string[],
    sessionId: string,
    input: NoteInput = note,
  ) => {
    await runTools(cookie, [{ name: 'save_note', input }]);

    const saved = await notes(sessionId);

    return saved.at(-1)!._id.toHexString();
  };

  describe('notes', () => {
    it('saves a note and reads it back by kind and id', async () => {
      const { cookie } = await onboardedUser();
      const sessionId = await startSession(cookie);
      const noteId = await saveNote(cookie, sessionId);

      const [part] = await lastToolParts(sessionId);

      expect(part).toMatchObject({
        type: 'tool-save_note',
        state: 'output-available',
        toolMetadata: {
          icon: 'note',
          active: 'Saving a note',
          done: 'Saved a note',
          failed: "Couldn't save the note",
        },
        output: {
          document: { kind: 'note', id: noteId, name: 'Launch plan' },
        },
      });

      const response = await get(
        `/sessions/${sessionId}/documents/note/${noteId}`,
        cookie,
      );

      expect(response.status).toBe(200);

      expect(response.body).toEqual({
        id: noteId,
        kind: 'note',
        name: 'Launch plan',
        body: note.body,
        createdAt: expect.any(String),
      });
    });

    it('saves every save as a new note and leaves the earlier one untouched', async () => {
      const { cookie } = await onboardedUser();
      const sessionId = await startSession(cookie);
      await saveNote(cookie, sessionId);
      const [before] = await notes(sessionId);

      await saveNote(cookie, sessionId, {
        name: 'Launch plan, shorter',
        body: '- Post on Monday',
      });

      const [after, second] = await notes(sessionId);

      expect(after).toEqual(before);
      expect(second).toMatchObject({ title: 'Launch plan, shorter' });
    });

    it.each([
      ['an empty name', { ...note, name: '  ' }],
      [
        'a name over the cap',
        { ...note, name: 'x'.repeat(DOCUMENT_NAME_MAX_LENGTH + 1) },
      ],
      ['an empty body', { ...note, body: '' }],
      [
        'a body over the cap',
        { ...note, body: 'x'.repeat(NOTE_BODY_MAX_LENGTH + 1) },
      ],
    ])(
      'rejects %s back to the model and saves nothing',
      async (_case, input) => {
        const { cookie } = await onboardedUser();
        const sessionId = await startSession(cookie);

        await runTools(cookie, [{ name: 'save_note', input }]);

        expect(await notes(sessionId)).toHaveLength(0);

        const [result] = lastToolResults();

        expect(result).toMatchObject({
          tool_use_id: 'toolu_0',
          is_error: true,
        });

        const [part] = await lastToolParts(sessionId);

        expect(part).toMatchObject({
          type: 'tool-save_note',
          state: 'output-error',
        });
      },
    );
  });

  describe('reading', () => {
    it('refuses an unknown kind with a 400', async () => {
      const { cookie } = await onboardedUser();
      const sessionId = await startSession(cookie);
      const noteId = await saveNote(cookie, sessionId);

      const response = await get(
        `/sessions/${sessionId}/documents/essay/${noteId}`,
        cookie,
      );

      expect(response.status).toBe(400);
    });

    it('returns 404 for a document from another session or user, or an id that is not one', async () => {
      const { cookie } = await onboardedUser();
      const sessionId = await startSession(cookie);
      const noteId = await saveNote(cookie, sessionId);

      const stranger = await onboardedUser('bola@example.com');
      const otherSessionId = await startSession(stranger.cookie);

      const statuses = await Promise.all(
        [
          [`/sessions/${otherSessionId}/documents/note/${noteId}`, cookie],
          [`/sessions/${sessionId}/documents/note/${noteId}`, stranger.cookie],
          [`/sessions/${sessionId}/documents/note/not-an-id`, cookie],
          [
            `/sessions/${sessionId}/documents/note/${new Types.ObjectId().toHexString()}`,
            cookie,
          ],
        ].map(
          async ([path, as]) =>
            (await get(path as string, as as string[])).status,
        ),
      );

      expect(statuses).toEqual([404, 404, 404, 404]);
    });

    it('needs a profile', async () => {
      const { cookie } = await signUp(app);

      const response = await get(
        `/sessions/${new Types.ObjectId().toHexString()}/documents/note/${new Types.ObjectId().toHexString()}`,
        cookie,
      );

      expect(response.status).toBe(403);
    });
  });
});
