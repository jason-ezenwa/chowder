import { type DocumentKind, type SessionStatus, type ToolIcon } from '@chowder/contracts'
import { GearIcon } from '@phosphor-icons/react/dist/csr/Gear'
import { ListBulletsIcon } from '@phosphor-icons/react/dist/csr/ListBullets'
import { NoteIcon } from '@phosphor-icons/react/dist/csr/Note'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import type { IconComponent } from '@/components/session/session.types'
import { PATHS } from '@/lib/auth/auth.constants'
import type { BadgeVariant } from './sessions.types'

// The only icon list the web app keeps, one per icon a tool may name. A stored
// part naming an icon not listed here falls back to the gear.
export const TOOL_ICON_COMPONENTS: Record<ToolIcon, IconComponent> = {
  note: NoteIcon,
  pencil: PencilSimpleIcon,
  list: ListBulletsIcon,
}

export const FALLBACK_TOOL_STEP = { icon: GearIcon, active: 'Working', done: 'Worked', failed: "Didn't work" } as const

// Shown beside a step that errored or was cut off.
export const UNFINISHED_STEP_NOTE = "Didn't finish"

export const SESSION_STATUS_DISPLAY: Record<SessionStatus, { label: string; variant: BadgeVariant }> = {
  working: { label: 'Working', variant: 'working' },
  ready: { label: 'Ready', variant: 'ready' },
}

// How often an open session asks whether a turn started elsewhere has finished.
export const TURN_POLL_INTERVAL_MS = 3000

export const SESSION_QUERY_KEYS = {
  lists: ['sessions', 'list'] as const,
  list: (archived: boolean) => ['sessions', 'list', { archived }] as const,
  detail: (sessionId: string) => ['sessions', 'detail', sessionId] as const,
  // Outside the session's own key, so refreshing the session leaves open documents alone.
  document: (sessionId: string, kind: DocumentKind, documentId: string) =>
    ['documents', sessionId, kind, documentId] as const,
  usage: ['usage'] as const,
}

export const RUNNING_STATES: ReadonlySet<string> = new Set(['input-streaming', 'input-available'])

export const START_CHAT_FAILED = "We couldn't start this chat. Try again."

export const CRUMBS = [{ label: 'Past chats', to: PATHS.sessions }]
