import type { CreateProfileRequest } from '@chowder/contracts';
import { Types } from 'mongoose';
import { getTestDatabase } from './database';

const tastes: CreateProfileRequest = {
  diets: ['halal'],
  leaveOut: ['pork'],
  usualSpend: '5k',
};

// What onboarding leaves behind, written straight to the database.
export async function seedOnboarded(userId: string): Promise<void> {
  const now = new Date();

  await getTestDatabase()
    .collection('profiles')
    .insertOne({
      user: new Types.ObjectId(userId),
      ...tastes,
      createdAt: now,
      updatedAt: now,
    });
}

// The user's chat as a stopped or failed turn leaves it: created, with its
// first message stored and unanswered.
export async function seedChat(
  userId: string,
  firstMessage: string,
): Promise<string> {
  const now = new Date();
  const db = getTestDatabase();

  const { insertedId } = await db.collection('agent-sessions').insertOne({
    user: new Types.ObjectId(userId),
    turnStartedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  await db.collection('messages').insertOne({
    session: insertedId,
    uiId: 'msg-first',
    role: 'user',
    parts: [{ type: 'text', text: firstMessage }],
    usage: null,
    createdAt: now,
  });

  return insertedId.toHexString();
}

// Stored messages alternating user and assistant, a second apart from
// `from`, with uiIds `msg-0`, `msg-1` and so on.
export async function seedMessages(
  sessionId: string,
  count: number,
  from: Date,
): Promise<void> {
  await getTestDatabase()
    .collection('messages')
    .insertMany(
      Array.from({ length: count }, (_, index) => ({
        session: new Types.ObjectId(sessionId),
        uiId: `msg-${index}`,
        role: index % 2 === 0 ? 'user' : 'assistant',
        parts: [{ type: 'text', text: `Message ${index}` }],
        usage: null,
        createdAt: new Date(from.getTime() + index * 1000),
      })),
    );
}

export function findChat(userId: string) {
  return getTestDatabase()
    .collection('agent-sessions')
    .find({ user: new Types.ObjectId(userId) })
    .toArray();
}

export function findSession(sessionId: string) {
  return getTestDatabase()
    .collection('agent-sessions')
    .findOne({ _id: new Types.ObjectId(sessionId) });
}

export function findMessages(sessionId: string) {
  return getTestDatabase()
    .collection('messages')
    .find({ session: new Types.ObjectId(sessionId) })
    .sort({ createdAt: 1, _id: 1 })
    .toArray();
}

export function setSession(sessionId: string, fields: Record<string, unknown>) {
  return getTestDatabase()
    .collection('agent-sessions')
    .updateOne({ _id: new Types.ObjectId(sessionId) }, { $set: fields });
}

export function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;

  const promise = new Promise<void>((done) => {
    resolve = done;
  });

  return { promise, resolve };
}
