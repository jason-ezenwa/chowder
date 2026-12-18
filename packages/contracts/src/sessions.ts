// `working` while a turn runs.
export const SESSION_STATUSES = ["working", "ready"] as const;
export type SessionStatus = (typeof SESSION_STATUSES)[number];

export const SESSION_LIMITS = {
  userMessagesPerMonth: 300,
  turnMessageMaxLength: 30_000,
  messageIdMaxLength: 100,
  // GET /chat's latest page, and the default for an older page.
  chatPageSize: 30,
  chatPageMaxSize: 100,
} as const;

export const SESSION_ERROR_CODES = [
  "monthly-message-limit",
  "turn-running",
  "nothing-to-answer",
  // An approval for a tool call the latest reply isn't waiting on.
  "no-pending-approval",
  // Sent as a turn stream's error: the message was declined and taken back.
  "reply-declined",
] as const;

export type SessionErrorCode = (typeof SESSION_ERROR_CODES)[number];

// A new message, or the user's answer to the tool call the latest reply is
// waiting on (the order confirmation card).
export type RunTurnRequest = {
  message?: { id: string; text: string };
  approval?: { id: string; approved: boolean };
};

// Messages are AI SDK UI messages; typed loosely so the contracts don't
// depend on the SDK.
export type SessionMessage = {
  id: string;
  role: "user" | "assistant";
  parts: object[];
};

export type UsageCount = { used: number; limit: number; resetsAt: string };

// GET /usage: the same count GET /chat carries.
export type UsageResponse = UsageCount;

// GET /chat: the user's one chat and its latest page, oldest first. `id` is
// null until the first message creates the chat.
export type ChatResponse = {
  id: string | null;
  status: SessionStatus;
  messages: SessionMessage[];
  hasEarlier: boolean;
  usage: UsageCount;
};

// GET /chat/messages: the page before `before`, a message id.
export type ChatMessagesQuery = {
  before: string;
  limit?: number;
};

export type ChatMessagesPage = {
  messages: SessionMessage[];
  hasEarlier: boolean;
};

// The 429 body for `monthly-message-limit`.
export type MonthlyMessageLimitError = {
  code: "monthly-message-limit";
  message: string;
  used: number;
  limit: number;
  resetsAt: string;
};
