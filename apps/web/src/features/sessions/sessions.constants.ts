import { type DocumentKind, type ToolIcon } from '@chowder/contracts'
import { BowlFoodIcon } from '@phosphor-icons/react/dist/csr/BowlFood'
import { CalendarIcon } from '@phosphor-icons/react/dist/csr/Calendar'
import { GearIcon } from '@phosphor-icons/react/dist/csr/Gear'
import { ListBulletsIcon } from '@phosphor-icons/react/dist/csr/ListBullets'
import { MapPinIcon } from '@phosphor-icons/react/dist/csr/MapPin'
import { NoteIcon } from '@phosphor-icons/react/dist/csr/Note'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { PlugIcon } from '@phosphor-icons/react/dist/csr/Plug'
import { StorefrontIcon } from '@phosphor-icons/react/dist/csr/Storefront'
import type { IconComponent } from '@/components/session/session.types'
import { API_BASE_URL } from '@/lib/api/base-url'

// The only icon list the web app keeps, one per icon a tool may name. A stored
// part naming an icon not listed here falls back to the gear.
export const TOOL_ICON_COMPONENTS: Record<ToolIcon, IconComponent> = {
  note: NoteIcon,
  pencil: PencilSimpleIcon,
  list: ListBulletsIcon,
  storefront: StorefrontIcon,
  'map-pin': MapPinIcon,
  bowl: BowlFoodIcon,
  calendar: CalendarIcon,
  plug: PlugIcon,
}

export const FALLBACK_TOOL_STEP = { icon: GearIcon, active: 'Working', done: 'Worked', failed: "Didn't work" } as const

// Shown beside a step that errored or was cut off.
export const UNFINISHED_STEP_NOTE = "Didn't finish"

// How often the open chat asks whether a turn started elsewhere has finished.
export const TURN_POLL_INTERVAL_MS = 3000

export const SESSION_QUERY_KEYS = {
  chat: ['chat'] as const,
  // Outside the chat's own key, so refreshing the chat leaves open documents alone.
  document: (kind: DocumentKind, documentId: string) => ['documents', kind, documentId] as const,
}

// The tool parts drawn as a card after their step, besides any that saved a document.
export const CARD_TOOL_PARTS = {
  recommendMeals: 'tool-recommend_meals',
  showChowdeckConnect: 'tool-show_chowdeck_connect',
  saveMealPlan: 'tool-save_meal_plan',
} as const

export const RUNNING_STATES: ReadonlySet<string> = new Set(['input-streaming', 'input-available'])

// Absolute: the chat transport calls fetch itself, without apiFetch's base URL.
export const TURNS_URL = `${API_BASE_URL}/api/chat/turns`
