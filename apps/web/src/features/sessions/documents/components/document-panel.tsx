import { DOCUMENT_KINDS, isDocumentKind, type DocumentKind } from '@chowder/contracts'
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import {
  OutputPanel,
  OutputPanelBar,
  OutputPanelContent,
  OutputPanelLoading,
  OutputPanelMessage,
  OutputPanelPage,
  OutputPanelTab,
  OutputPanelTabs,
} from '@/components/session/output-panel'
import { documentQueryOptions } from '../../sessions-api'
import { DOCUMENT_KIND_DISPLAY, EMPTY_TAB_COPY } from '../documents.constants'
import type { OpenDocument, OutputTab } from '../documents.types'
import { NoteView } from './note-view'

// Fetched by id when it opens, once the chat's id is known; the response's kind picks how it is drawn.
function DocumentContent({ sessionId, document }: { sessionId: string | null; document: OpenDocument }) {
  const { data, isError } = useQuery(documentQueryOptions(sessionId, document.kind, document.id))
  const label = DOCUMENT_KIND_DISPLAY[document.kind].label.toLowerCase()

  if (isError) return <OutputPanelMessage>{`We couldn't load this ${label}.`}</OutputPanelMessage>
  if (!data) return <OutputPanelLoading aria-label={`Loading ${label}`} />

  switch (data.kind) {
    case 'note':
      return <NoteView note={data} />
  }
}

function isOutputTab(value: string): value is OutputTab {
  return isDocumentKind(value)
}

// The documents the chat saved: one tab per kind, each showing one document. `bar` fills the
// row above: a tab list, and any actions beside it. The children are further tabs' contents.
export function DocumentPanel({
  sessionId,
  tab,
  documents,
  onTabChange,
  bar,
  children,
}: {
  // The chat's id: null until its first turn is saved.
  sessionId: string | null
  tab: OutputTab
  // The document each tab shows: the one opened from a card, else the newest of its kind.
  documents: Partial<Record<DocumentKind, OpenDocument>>
  onTabChange: (tab: OutputTab) => void
  bar: ReactNode
  children?: ReactNode
}) {
  return (
    <OutputPanel
      value={tab}
      onValueChange={(value) => {
        if (isOutputTab(value)) onTabChange(value)
      }}
    >
      <OutputPanelBar>{bar}</OutputPanelBar>
      {DOCUMENT_KINDS.map((kind) => {
        const document = documents[kind]

        return (
          <OutputPanelContent key={kind} value={kind}>
            {document ? (
              <OutputPanelPage>
                <DocumentContent sessionId={sessionId} document={document} />
              </OutputPanelPage>
            ) : (
              <OutputPanelMessage className="px-1 pt-2">{EMPTY_TAB_COPY[kind]}</OutputPanelMessage>
            )}
          </OutputPanelContent>
        )
      })}
      {children}
    </OutputPanel>
  )
}

// One tab per kind, each with its icon, for the panel beside the chat. The children are further tabs.
export function DocumentTabs({ children }: { children?: ReactNode }) {
  return (
    <OutputPanelTabs aria-label="Outputs">
      {DOCUMENT_KINDS.map((kind) => {
        const { label, icon: KindIcon } = DOCUMENT_KIND_DISPLAY[kind]

        return (
          <OutputPanelTab key={kind} value={kind}>
            <KindIcon aria-hidden="true" />
            {label}
          </OutputPanelTab>
        )
      })}
      {children}
    </OutputPanelTabs>
  )
}

// The tabs across the width with no icons, for phones. The children are further tabs.
export function DocumentTabsFullWidth({ children }: { children?: ReactNode }) {
  return (
    <OutputPanelTabs fill aria-label="Outputs">
      {DOCUMENT_KINDS.map((kind) => (
        <OutputPanelTab key={kind} value={kind}>
          {DOCUMENT_KIND_DISPLAY[kind].label}
        </OutputPanelTab>
      ))}
      {children}
    </OutputPanelTabs>
  )
}
