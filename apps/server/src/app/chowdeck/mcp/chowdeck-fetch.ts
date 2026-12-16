import { isTransientStatus } from '../chowdeck.utils';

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

// Every request to Chowdeck gets a timeout, and failures are remembered so a
// refresh that failed on a 5xx isn't taken for a refused one.
export function trackedFetch(timeoutMs: number): TrackedFetch {
  const failures: FetchFailures = {
    transient: false,
    insufficientScope: false,
  };

  const fetchWithTimeout: typeof globalThis.fetch = async (input, init) => {
    // The optional server-sent event stream stays open and isn't part of any
    // call, so it gets no timeout and its failures don't count.
    if (isEventStream(init)) return globalThis.fetch(input, init);

    const timeout = AbortSignal.timeout(timeoutMs);

    const signal = init?.signal
      ? AbortSignal.any([init.signal, timeout])
      : timeout;

    try {
      const response = await globalThis.fetch(input, { ...init, signal });
      if (isTransientStatus(response.status)) failures.transient = true;

      if (response.status === 403 && isInsufficientScope(response)) {
        failures.insufficientScope = true;
      }

      return response;
    } catch (error) {
      failures.transient = true;
      throw error;
    }
  };

  return {
    fetch: fetchWithTimeout,
    failures: () => ({ ...failures }),
    reset: () => {
      failures.transient = false;
      failures.insufficientScope = false;
    },
  };
}

function isEventStream(init: RequestInit | undefined): boolean {
  return (
    (init?.method ?? 'GET') === 'GET' &&
    new Headers(init?.headers).get('accept') === 'text/event-stream'
  );
}

// RFC 6750: Bearer error="insufficient_scope".
function isInsufficientScope(response: Response): boolean {
  const header = response.headers.get('www-authenticate') ?? '';
  return /\berror="?insufficient_scope"?/i.test(header);
}
