import { UTCDate } from '@date-fns/utc';
import type { SessionMessage, SessionStatus } from '@chowder/contracts';
import { isToolUIPart, type UIMessage } from 'ai';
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

type Parts = UIMessage['parts'];

// The approval ids of tool calls still waiting on the user.
export function pendingApprovalIds(parts: Parts): string[] {
  return parts.flatMap((part) =>
    isToolUIPart(part) && part.state === 'approval-requested'
      ? [part.approval.id]
      : [],
  );
}

// The parts with those pending approvals answered. Everything else stays as
// stored, so the history the model already read doesn't change.
export function answerApprovals(
  parts: Parts,
  ids: string[],
  answer: { approved: boolean; reason?: string },
): Parts {
  return parts.map((part) =>
    isToolUIPart(part) &&
    part.state === 'approval-requested' &&
    ids.includes(part.approval.id)
      ? {
          ...part,
          state: 'approval-responded' as const,
          approval: { ...part.approval, ...answer },
        }
      : part,
  ) as Parts;
}
