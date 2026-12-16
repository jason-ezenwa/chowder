import type { NoteDocumentResponse } from '@chowder/contracts'
import { AgentMessage, MessageMarkdown } from '@/components/session/message'

export function NoteView({ note }: { note: NoteDocumentResponse }) {
  return (
    <article aria-label={`Note: ${note.name}`} className="flex flex-col gap-4">
      <h2 className="text-doc-title">{note.name}</h2>
      <AgentMessage>
        <MessageMarkdown>{note.body}</MessageMarkdown>
      </AgentMessage>
    </article>
  )
}
