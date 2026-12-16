import { UTCDate } from '@date-fns/utc';
import {
  SESSION_LIMITS,
  type SessionDetail,
  type SessionStatus,
  type SessionSummary,
} from '@chowder/contracts';
import type { UIMessage } from 'ai';
import { addMonths, startOfMonth } from 'date-fns';
import type { AgentSessionDocument } from './session.schema';
import type { MonthlyPeriod } from './sessions.types';

// The UTC calendar month `now` falls in.
export function monthlyPeriod(now: Date): MonthlyPeriod {
  const start = startOfMonth(new UTCDate(now));

  return { start: new Date(start), resetsAt: new Date(addMonths(start, 1)) };
}

// A session is named after its first message, cut at a word where it can be.
export function titleFromMessage(message: string): string {
  const oneLine = message.replace(/\s+/g, ' ').trim();
  const max = SESSION_LIMITS.titleMaxLength;

  if (oneLine.length <= max) return oneLine;

  const cut = oneLine.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');

  return `${lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut}…`;
}

// Claude's compaction summary goes back to the API but never to the screen.
export function isCompactionPart(part: UIMessage['parts'][number]): boolean {
  return (
    part.type === 'text' &&
    part.providerMetadata?.anthropic?.type === 'compaction'
  );
}

function statusOf(session: AgentSessionDocument): SessionStatus {
  return session.turnStartedAt ? 'working' : 'ready';
}

export function toSessionSummary(
  session: AgentSessionDocument,
): SessionSummary {
  return {
    id: session.id,
    title: session.title,
    status: statusOf(session),
    archivedAt: session.archivedAt?.toISOString() ?? null,
    createdAt: session.createdAt.toISOString(),
  };
}

export function toSessionDetail(
  session: AgentSessionDocument,
  messages: UIMessage[],
): SessionDetail {
  return {
    id: session.id,
    title: session.title,
    status: statusOf(session),
    archivedAt: session.archivedAt?.toISOString() ?? null,
    userMessageCount: session.userMessageCount,
    messageLimit: SESSION_LIMITS.userMessagesPerSession,
    messages: messages.map(({ id, role, parts }) => ({
      id,
      role: role === 'assistant' ? 'assistant' : 'user',
      parts: parts.filter((part) => !isCompactionPart(part)),
    })),
  };
}
