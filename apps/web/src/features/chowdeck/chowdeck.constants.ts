import type { ChowdeckConnectionStatus } from '@chowder/contracts'

export const CHOWDECK_QUERY_KEYS = {
  connection: ['chowdeck', 'connection'] as const,
  addresses: ['chowdeck', 'addresses'] as const,
  search: (q: string, sessionToken: string) => ['chowdeck', 'addresses', 'search', sessionToken, q] as const,
}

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
