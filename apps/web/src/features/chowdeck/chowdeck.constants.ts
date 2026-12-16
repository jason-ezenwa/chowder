import type { ChowdeckConnectionStatus } from '@chowder/contracts'
import { cva } from 'class-variance-authority'

export const CHOWDECK_QUERY_KEYS = {
  connection: ['chowdeck', 'connection'] as const,
  addresses: ['chowdeck', 'addresses'] as const,
  search: (q: string, sessionToken: string) => ['chowdeck', 'addresses', 'search', sessionToken, q] as const,
}

// Saved addresses live on Chowdeck, so each fetch is a Chowdeck call. A minute spares one per screen
// and window focus; saving an address refetches at once, and edits made in the Chowdeck app show within it.
export const SAVED_ADDRESSES_STALE_TIME_MS = 60_000

// The status as the profile hub and Connected apps word it.
export const CONNECTION_STATUS_LABELS: Record<ChowdeckConnectionStatus, string> = {
  connected: 'Connected',
  'reconnect-required': 'Reconnect',
  'not-connected': 'Not connected',
}

// Where the connect flow came from, so a cancelled sign-in on Chowdeck can offer the way back.
export const RETURN_TO_STORAGE_KEY = 'chowdeck-return-to'

// The message a chat connect card answered, put back in the composer when the flow returns to the chat.
export const CHAT_PREFILL_STORAGE_KEY = 'chowdeck-chat-prefill'

// The Delivery addresses row with no default yet.
export const NO_DEFAULT_ADDRESS_HINTS = {
  connected: 'Choose where food goes',
  disconnected: 'Connect Chowdeck to add one',
} as const

// What a failed Chowdeck call tells the user; the server's message is for logs and API clients.
// Not-connected and reconnect-required send the user to connect instead.
export const CHOWDECK_ERROR_MESSAGES = {
  'chowdeck-unavailable': "Chowdeck isn't responding. Try again.",
  'chowdeck-request-failed': "Chowdeck couldn't do that. Check the address and try again.",
} as const

export const SOMETHING_WENT_WRONG_MESSAGE = 'Something went wrong. Try again.'

// Chowdeck's initials in its own colours. lg leads the Connect screen, md the Connected apps card, sm the chat's connect card.
export const chowdeckMarkVariants = cva(
  'flex shrink-0 items-center justify-center rounded-full bg-chowdeck tracking-[0.02em] text-chowdeck-foreground',
  {
    variants: {
      size: {
        sm: 'size-10 text-caption font-bold',
        md: 'size-12 text-tile font-bold',
        lg: 'size-14 text-doc-title font-bold',
      },
    },
    defaultVariants: { size: 'md' },
  },
)
