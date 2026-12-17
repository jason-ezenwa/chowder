import type { ChowdeckConnectReason, Meal, SessionErrorCode, UsageCount } from '@chowder/contracts'
import type { UIMessage } from 'ai'
import type { ComposerStatus } from '@/components/session/session.types'
import type { DocumentAnnouncement, SavedMealPlan } from '../sessions.types'
import type { CHAT_ERRORS } from './chat.constants'

// The server's codes, plus `failed` for anything else.
export type TurnErrorCode = SessionErrorCode | 'failed'

export type ChatErrorCode = keyof typeof CHAT_ERRORS

// A message the server refused, put back in the composer. `declined`: the agent declined to answer it.
export type UnsentDraft = { text: string; key: string; declined?: boolean }

// Pages loaded before `above`, the live chat's first message. `available`: there are older ones still.
export type EarlierPages = { messages: UIMessage[]; available: boolean; above: string | undefined }

// Router state for the chat. `prefill`: the composer opens with this text, ready to finish and send.
export type ChatLocationState = { prefill?: string }

// The composer's state, or `limit` when the month's messages are used up.
export type SessionComposerState = Exclude<ComposerStatus, 'closed'> | 'limit'

export type DocumentCardProps = {
  activeDocumentId: string | null
  onOpenDocument: (document: DocumentAnnouncement) => void
}

// The chat's conversation and what can be done to it, as the chat page draws it.
export type SessionChatState = {
  // Every message loaded, earlier pages included, oldest first.
  messages: UIMessage[]
  busy: boolean
  waiting: boolean
  error: ChatErrorCode | null
  unsent: UnsentDraft | null
  // The month's usage once it is used up, from the chat or a refused turn.
  limit: UsageCount | null
  send: (text: string) => void
  retry: () => void
  canStop: boolean
  stopping: boolean
  stop: () => Promise<void>
  // Older messages than the first loaded one.
  earlier: { available: boolean; loading: boolean; load: () => void }
}

export type Prefill = { text: string; key: string }

export type ChowdeckTitleProps = { title: string }

export type ChowdeckConnectCardProps = { reason: ChowdeckConnectReason; answering: string | undefined }

export type MealPlanSavedProps = { plan: SavedMealPlan }

export type MealThumbProps = { image: string | undefined }

export type RecommendationCardProps = { meals: Meal[] }
