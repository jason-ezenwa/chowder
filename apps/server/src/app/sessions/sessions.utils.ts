import { UTCDate } from '@date-fns/utc';
import type { SessionMessage, SessionStatus } from '@chowder/contracts';
import type { UIMessage } from 'ai';
import { addMonths, startOfMonth } from 'date-fns';
import type { AgentSessionDocument } from './session.schema';
import type { MonthlyPeriod } from './sessions.types';

// The UTC calendar month `now` falls in.
export function monthlyPeriod(now: Date): MonthlyPeriod {
  const start = startOfMonth(new UTCDate(now));

  return { start: new Date(start), resetsAt: new Date(addMonths(start, 1)) };
}

// Claude's compaction summary goes back to the API but never to the screen.
export function isCompactionPart(part: UIMessage['parts'][number]): boolean {
  return (
    part.type === 'text' &&
    part.providerMetadata?.anthropic?.type === 'compaction'
  );
}

export function statusOf(session: AgentSessionDocument | null): SessionStatus {
  return session?.turnStartedAt ? 'working' : 'ready';
}

export function toSessionMessage({
  id,
  role,
  parts,
}: UIMessage): SessionMessage {
  return {
    id,
    role: role === 'assistant' ? 'assistant' : 'user',
    parts: parts.filter((part) => !isCompactionPart(part)),
  };
}
