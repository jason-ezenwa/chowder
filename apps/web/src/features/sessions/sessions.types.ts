import type { ChatResponse, ChowdeckConnectReason, Meal } from '@chowder/contracts'
import type { UIMessage } from 'ai'
import type { IconComponent } from '@/components/session/session.types'

// One tool call, as the chat draws it.
export type ToolStep = {
  id: string
  icon: IconComponent
  label: string
  note: string | null
  running: boolean
  // Errored, or cut off when its reply stopped.
  unfinished: boolean
}

// The saved plan as `save_meal_plan` reports it. `total` is in kobo.
export type SavedMealPlan = { weekOf: string; total: number }

// What a run of steps leaves behind in the chat, drawn as cards right after it.
export type CardBlock =
  | { kind: 'recommendation'; key: string; meals: Meal[] }
  | { kind: 'chowdeck-connect'; key: string; reason: ChowdeckConnectReason }
  | { kind: 'meal-plan-saved'; key: string; plan: SavedMealPlan }
  | { kind: 'order-confirmation'; key: string; quoteId: string; approvalId: string }

// A run of consecutive parts in one assistant message. The cards a run of steps left follow it.
export type MessageBlock =
  | { kind: 'text'; key: string; text: string }
  | { kind: 'steps'; key: string; steps: ToolStep[] }
  | CardBlock

export type Part = UIMessage['parts'][number]
export type ToolPart = Extract<Part, { toolCallId: string }>

export type ChatViewProps = { stored: ChatResponse; fresh: boolean }
