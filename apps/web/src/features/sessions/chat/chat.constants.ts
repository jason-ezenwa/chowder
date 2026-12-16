import { APP_CONFIG } from '@chowder/contracts'
import type { ChatErrorCode, TurnErrorCode } from './chat.types'

// Turns the server turned away without storing the message.
export const REFUSED_TURN_CODES: ReadonlySet<TurnErrorCode> = new Set<TurnErrorCode>([
  'turn-running',
  'session-archived',
  'session-message-limit',
  'nothing-to-answer',
])

// The only turn errors the chat shows; the composer explains the archived and limit states.
export const CHAT_ERRORS = {
  'not-sent': "Your message wasn't sent. Try sending it again.",
  failed: 'Something went wrong. Try again.',
  stopped: 'You stopped this reply.',
  unanswered: "This message hasn't been answered.",
  declined: `${APP_CONFIG.agent.name} couldn't answer that message, so it's back in the box. Try rewording it.`,
  'declined-first': `${APP_CONFIG.agent.name} couldn't answer this. Start a new session and word it differently.`,
} as const

// Errors the chat offers a Retry for.
export const RETRYABLE_CHAT_ERRORS: ReadonlySet<ChatErrorCode> = new Set<ChatErrorCode>(['failed', 'stopped', 'unanswered'])
