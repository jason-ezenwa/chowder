import type { SessionContext } from '../common/common.types';
import type { MessageDocument } from './message.schema';
import type { MESSAGE_ROLES } from './sessions.constants';

export type MonthlyPeriod = {
  start: Date;
  resetsAt: Date;
};

// A turn holding the session's lock, identified by its own stamp.
// `messageId`: the user message it answers.
export type ClaimedTurn = SessionContext & {
  startedAt: Date;
  messageId: string;
};

// The turn lock a turn holds, identified by its own stamp.
export type ClaimedLock = Pick<ClaimedTurn, 'sessionId' | 'startedAt'>;

export type MessageRole = (typeof MESSAGE_ROLES)[number];

export type MessagePosition = Pick<MessageDocument, '_id' | 'createdAt'>;
