import { APP_CONFIG, type ChowdeckConnectReason } from '@chowder/contracts'
import type { ChatErrorCode, TurnErrorCode } from './chat.types'

// Turns the server turned away without storing the message.
export const REFUSED_TURN_CODES: ReadonlySet<TurnErrorCode> = new Set<TurnErrorCode>([
  'turn-running',
  'monthly-message-limit',
  'nothing-to-answer',
])

// The only turn errors the chat shows; the composer explains the monthly limit.
export const CHAT_ERRORS = {
  'not-sent': "Your message wasn't sent. Try sending it again.",
  failed: 'Something went wrong. Try again.',
  stopped: 'You stopped this reply.',
  unanswered: "This message hasn't been answered.",
  declined: `${APP_CONFIG.agent.name} couldn't answer that message, so it's back in the box. Try rewording it.`,
} as const

// Errors the chat offers a Retry for.
export const RETRYABLE_CHAT_ERRORS: ReadonlySet<ChatErrorCode> = new Set<ChatErrorCode>(['failed', 'stopped', 'unanswered'])

export const EARLIER_FAILED = "We couldn't load earlier messages. Try again."
export const CONFIRM_FAILED = "Couldn't confirm your order. Try again."

// The chat's Chowdeck card for each reason the agent gives.
export const CHOWDECK_CONNECT_CARD: Record<ChowdeckConnectReason, { title: string; line: string; button: string }> = {
  connect: {
    title: 'Connect Chowdeck to order',
    line: "I find what's open near you, and your addresses, through your Chowdeck account.",
    button: 'Connect Chowdeck',
  },
  reconnect: {
    title: 'Chowdeck signed you out',
    line: 'Sign in again so I can keep finding food for you.',
    button: 'Reconnect Chowdeck',
  },
}

// Picks the name out of a card title, to set it in Chowdeck's colour.
export const CHOWDECK_NAME = /(Chowdeck)/
