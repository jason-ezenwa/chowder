import { type ToolIcon } from '@chowder/contracts'
import { BasketIcon } from '@phosphor-icons/react/dist/csr/Basket'
import { BowlFoodIcon } from '@phosphor-icons/react/dist/csr/BowlFood'
import { CalendarIcon } from '@phosphor-icons/react/dist/csr/Calendar'
import { GearIcon } from '@phosphor-icons/react/dist/csr/Gear'
import { ListBulletsIcon } from '@phosphor-icons/react/dist/csr/ListBullets'
import { MapPinIcon } from '@phosphor-icons/react/dist/csr/MapPin'
import { NoteIcon } from '@phosphor-icons/react/dist/csr/Note'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { PlugIcon } from '@phosphor-icons/react/dist/csr/Plug'
import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt'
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
  basket: BasketIcon,
  receipt: ReceiptIcon,
}

export const FALLBACK_TOOL_STEP = { icon: GearIcon, active: 'Working', done: 'Worked', failed: "Didn't work" } as const

// Shown beside a step that errored or was cut off.
export const UNFINISHED_STEP_NOTE = "Didn't finish"

// How often the open chat asks whether a turn started elsewhere has finished.
export const TURN_POLL_INTERVAL_MS = 3000

export const SESSION_QUERY_KEYS = {
  chat: ['chat'] as const,
}

// The tool parts drawn as a card after their step.
export const CARD_TOOL_PARTS = {
  recommendMeals: 'tool-recommend_meals',
  showChowdeckConnect: 'tool-show_chowdeck_connect',
  saveMealPlan: 'tool-save_meal_plan',
  placeOrder: 'tool-place_order',
} as const

// A tool call waiting on the user's tap, and one they turned down by moving on.
export const AWAITING_CONFIRMATION_LABEL = 'Waiting for you to confirm'
export const NOT_CONFIRMED_LABEL = 'Not confirmed'

export const RUNNING_STATES: ReadonlySet<string> = new Set(['input-streaming', 'input-available'])

// Absolute: the chat transport calls fetch itself, without apiFetch's base URL.
export const TURNS_URL = `${API_BASE_URL}/api/chat/turns`
