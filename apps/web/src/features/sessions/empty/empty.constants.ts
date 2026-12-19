import { CalendarBlankIcon } from '@phosphor-icons/react/dist/csr/CalendarBlank'
import { CoinsIcon } from '@phosphor-icons/react/dist/csr/Coins'
import { LeafIcon } from '@phosphor-icons/react/dist/csr/Leaf'
import type { ChatSuggestion } from './empty.types'

// Tapping one sends it as the first message.
export const CHAT_SUGGESTIONS: readonly ChatSuggestion[] = [
  { icon: CoinsIcon, tone: 'orange', message: 'Lunch under ₦5k' },
  { icon: LeafIcon, tone: 'green', message: 'Something light' },
  { icon: CalendarBlankIcon, tone: 'blue', message: 'Plan this week’s lunches' },
]

// The hour each part of the day starts at, latest first.
export const DAY_PARTS = [
  { from: 17, label: 'Good evening' },
  { from: 12, label: 'Good afternoon' },
  { from: 0, label: 'Good morning' },
] as const

// The local day Wisp last visited the empty chat.
export const WISP_VISIT_KEY = 'chowder:wisp-visit'
