import {
  CHOWDECK_ERROR_CODES,
  CHOWDECK_RETURN_PATHS,
  isOneOf,
  type ChowdeckErrorCode,
  type ChowdeckReturnPath,
} from '@chowder/contracts'
import type { ChatLocationState } from '@/features/sessions/chat/chat.types'
import { ApiError } from '@/lib/api/api-fetch'
import { PATHS } from '@/lib/auth/auth.constants'
import { CHAT_PREFILL_STORAGE_KEY, CHOWDECK_ERROR_MESSAGES, SOMETHING_WENT_WRONG_MESSAGE } from './chowdeck.constants'

// The server allowlists returnTo too; checking here keeps a bad link from reaching it.
export function returnPathFrom(value: string | null): ChowdeckReturnPath {
  return isOneOf(CHOWDECK_RETURN_PATHS, value) ? value : PATHS.home
}

export function connectPath(returnTo: ChowdeckReturnPath): string {
  return `${PATHS.connectChowdeck}?${new URLSearchParams({ returnTo }).toString()}`
}

export function addressPickerPath(returnTo: ChowdeckReturnPath): string {
  return `${PATHS.chowdeckAddress}?${new URLSearchParams({ returnTo }).toString()}`
}

// Onboarding's step 3 is itself the Connect screen, and the flow ends in the chat.
function isOnboarding(returnTo: ChowdeckReturnPath): boolean {
  return returnTo === PATHS.onboardingConnect
}

// Where leaving the flow goes.
export function exitPath(returnTo: ChowdeckReturnPath): string {
  return isOnboarding(returnTo) ? PATHS.home : returnTo
}

export function retryPath(returnTo: ChowdeckReturnPath): string {
  return isOnboarding(returnTo) ? returnTo : connectPath(returnTo)
}

// Picking an address during onboarding finishes it.
export function afterAddressPicked(returnTo: ChowdeckReturnPath): { to: string; label: string } {
  return { to: exitPath(returnTo), label: isOnboarding(returnTo) ? 'Get started' : 'Continue' }
}

// Remembers the message a chat connect card answered, or forgets any earlier one when there's none.
export function rememberChatPrefill(text: string | undefined) {
  if (text) sessionStorage.setItem(CHAT_PREFILL_STORAGE_KEY, text)
  else sessionStorage.removeItem(CHAT_PREFILL_STORAGE_KEY)
}

export function forgetChatPrefill() {
  sessionStorage.removeItem(CHAT_PREFILL_STORAGE_KEY)
}

// Router state for leaving the flow: back in the chat, the composer opens with the message the card answered.
export function exitState(returnTo: ChowdeckReturnPath): ChatLocationState | undefined {
  const prefill = returnTo === PATHS.home ? sessionStorage.getItem(CHAT_PREFILL_STORAGE_KEY) : null
  return prefill ? { prefill } : undefined
}

export function chowdeckErrorCode(error: unknown): ChowdeckErrorCode | null {
  return error instanceof ApiError && isOneOf(CHOWDECK_ERROR_CODES, error.code) ? error.code : null
}

// The connection is gone or signed out, so the only fix is connecting again.
export function needsConnecting(error: unknown): boolean {
  const code = chowdeckErrorCode(error)
  return code === 'chowdeck-not-connected' || code === 'chowdeck-reconnect-required'
}

export function chowdeckErrorMessage(error: unknown): string {
  const code = chowdeckErrorCode(error)

  return code === 'chowdeck-unavailable' || code === 'chowdeck-request-failed'
    ? CHOWDECK_ERROR_MESSAGES[code]
    : SOMETHING_WENT_WRONG_MESSAGE
}
