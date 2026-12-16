import { OutputCard, OutputCardIcon, OutputCardMeta, OutputCardText, OutputCardTitle } from '@/components/session/output-card'
import { DOCUMENT_KIND_DISPLAY } from '../documents.constants'
import type { DocumentAnnouncement } from '../../sessions.types'

// A saved document in the chat, led by its kind's icon.
export function DocumentCard({
  document,
  active,
  onOpen,
}: {
  document: DocumentAnnouncement
  active: boolean
  onOpen: () => void
}) {
  const { label, icon } = DOCUMENT_KIND_DISPLAY[document.kind]

  return (
    <OutputCard active={active} onClick={onOpen} aria-label={`Open ${label.toLowerCase()}: ${document.name}`}>
      <OutputCardIcon icon={icon} />
      <OutputCardText>
        <OutputCardTitle>{label}</OutputCardTitle>
        <OutputCardMeta>{document.name}</OutputCardMeta>
      </OutputCardText>
    </OutputCard>
  )
}
