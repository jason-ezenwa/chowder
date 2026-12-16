import type { LanguageModelUsage } from 'ai';

// A running turn: aborting it cancels the call to Claude; `done` settles
// once the turn has released its lock.
export type RunningTurn = {
  messageId: string;
  stop: AbortController;
  done: Promise<void>;
};

// Why a reply wasn't saved. `declined`: Claude's safety checks declined the
// message and it was taken back.
export type TurnFailure =
  'stream-error' | 'stopped' | 'declined' | 'empty-reply';

export type TurnResult = {
  totalUsage: PromiseLike<LanguageModelUsage>;
  steps: PromiseLike<unknown[]>;
};
