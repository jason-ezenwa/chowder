import type { SessionContext } from '../common/common.types';
import type { Types } from 'mongoose';
import type { Message, MessageDocument } from './message.schema';
import type { MESSAGE_ROLES } from './sessions.constants';

export type MonthlyPeriod = {
  start: Date;
  resetsAt: Date;
};

// A turn holding the session's lock. `continues` is the assistant message it
// carries on after the user answered its pending approval.
export type ClaimedTurn = SessionContext & {
  startedAt: Date;
  messageId: string;
  continues?: string;
};

// The turn lock a turn holds, identified by its own stamp.
export type ClaimedLock = Pick<ClaimedTurn, 'sessionId' | 'startedAt'>;

export type MessageRole = (typeof MESSAGE_ROLES)[number];

export type MessagePosition = Pick<MessageDocument, '_id' | 'createdAt'>;

// What a turn checks on the newest messages before it runs.
export type LatestMessage = Pick<Message, 'role' | 'uiId' | 'parts'> & {
  _id: Types.ObjectId;
};
