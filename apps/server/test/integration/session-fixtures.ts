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

export async function seedSessions(
  userId: string,
  createdAt: Date[],
  extra: Record<string, unknown> = {},
): Promise<void> {
  await getTestDatabase()
    .collection('agent-sessions')
    .insertMany(
      createdAt.map((date) => ({
        user: new Types.ObjectId(userId),
        title: 'New session',
        userMessageCount: 1,
        turnStartedAt: null,
        archivedAt: null,
        createdAt: date,
        updatedAt: date,
        ...extra,
      })),
    );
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
