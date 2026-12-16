import type { ChowdeckReturnPath } from '@chowder/contracts'

export type ConnectChowdeckProps = {
  // Where the flow comes back to once an address is picked.
  returnTo: ChowdeckReturnPath
  notNowTo: string
}

// Why Chowdeck's sign-in didn't finish: cancelled on Chowdeck, a stale or reused sign-in, a code Chowdeck refused,
// Chowdeck not answering, or anything else.
export type CallbackFailure = 'cancelled' | 'expired' | 'refused' | 'unavailable' | 'failed'

export type CallbackLoaderData = { failure: CallbackFailure; returnTo: ChowdeckReturnPath }
