import type { ListToolsResult } from '@ai-sdk/mcp';
import type { MongoOAuthProvider } from '../oauth/mongo-oauth-provider';

// What the requests to Chowdeck saw, beyond the error the SDK raised.
export type FetchFailures = {
  // A failure that trying again may fix.
  transient: boolean;
  // A 403 whose WWW-Authenticate names insufficient_scope.
  insufficientScope: boolean;
};

export type TrackedFetch = {
  fetch: typeof globalThis.fetch;
  failures: () => FetchFailures;
  // Forgets what earlier calls saw, so one turn's calls are judged apart.
  reset: () => void;
};

// What a call's log line carries: sizes on success, the mapped code on failure.
export type ToolCallOutcome = {
  sessionId?: string;
  vendorId?: number;
  menuCategoryId?: number;
} & (
  | { ok: true; bytes: number; trimmedBytes?: number }
  | { ok: false; code: string; error: string }
);

export type CachedDefinitions = {
  generation: number;
  expiresAt: number;
  definitions: ListToolsResult;
};

export type AgentToolCallContext = {
  tracked: TrackedFetch;
  authProvider: MongoOAuthProvider;
  abortSignal: AbortSignal | undefined;
};
