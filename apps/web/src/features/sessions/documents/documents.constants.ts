import type { DocumentKind } from '@chowder/contracts'
import { NoteIcon } from '@phosphor-icons/react/dist/csr/Note'
import type { IconComponent } from '@/components/session/session.types'

// The only document list the web app keeps: each kind picks a card's look, the
// panel tab and the route that fetches it.
export const DOCUMENT_KIND_DISPLAY: Record<DocumentKind, { label: string; icon: IconComponent }> = {
  note: { label: 'Note', icon: NoteIcon },
}

// What each panel tab says before it has a document.
export const EMPTY_TAB_COPY: Record<DocumentKind, string> = {
  note: 'Ask for a note and it shows here.',
}
