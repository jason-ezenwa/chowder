// `working` while a turn runs.
export const SESSION_STATUSES = ["working", "ready"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_LIMITS = {
  sessionsPerMonth: 10,
  userMessagesPerSession: 40,
  turnMessageMaxLength: 30_000,
  messageIdMaxLength: 100,
  sessionsPageSize: 20,
  sessionsPageMaxSize: 50,
  titleMaxLength: 60,
} as const;

export const SESSION_ERROR_CODES = [
  "monthly-session-limit",
  "turn-running",
  "session-archived",
  "session-message-limit",
  "nothing-to-answer",
  // Sent as a turn stream's error: the message was declined and taken back.
  "reply-declined",
  // Sent as a turn stream's error: the session's first message was declined, and is kept.
  "first-message-declined",
] as const;

export type SessionErrorCode = (typeof SESSION_ERROR_CODES)[number];

// The session's first message, which its first turn answers.
export type CreateSessionRequest = { message: string };

export type CreateSessionResponse = { id: string };

export type RunTurnRequest = {
  message?: { id: string; text: string };
};

export type UpdateSessionRequest = { archived: boolean };

export type SessionSummary = {
  id: string;
  title: string;
  status: SessionStatus;
  archivedAt: string | null;
  createdAt: string;
};

// GET /sessions, newest first. `cursor` is the last id of the previous page.
export type ListSessionsQuery = {
  archived?: boolean;
  cursor?: string;
  limit?: number;
};

export type SessionPage = {
  items: SessionSummary[];
  // Null on the last page.
  nextCursor: string | null;
};

// Messages are AI SDK UI messages; typed loosely so the contracts don't
// depend on the SDK.
export type SessionDetail = {
  id: string;
  title: string;
  status: SessionStatus;
  archivedAt: string | null;
  userMessageCount: number;
  messageLimit: number;
  messages: SessionMessage[];
};

export type SessionMessage = {
  id: string;
  role: "user" | "assistant";
  parts: object[];
};

export type UsageCount = { used: number; limit: number; resetsAt: string };

export type UsageResponse = {
  sessions: UsageCount;
};

// The 429 body for `monthly-session-limit`.
export type MonthlySessionLimitError = {
  code: "monthly-session-limit";
  message: string;
  used: number;
  limit: number;
  resetsAt: string;
};
