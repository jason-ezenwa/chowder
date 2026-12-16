import type { SessionDetail } from '@chowder/contracts'
import { useState } from 'react'
import { PageHeader } from '@/components/app-frame/page-header'
import { OutputPanelClose, OutputPanelOpen } from '@/components/session/output-panel'
import { SessionChat, SessionChatFooter } from '@/components/session/session-chat'
import {
  OutputSheet,
  OutputSheetClose,
  OutputSheetHeader,
  OutputSheetSpacer,
  OutputSheetTitle,
  SessionAside,
  SessionBody,
  SessionFrame,
} from '@/components/session/session-layout'
import { useMediaQuery } from '@/hooks/use-media-query'
import { WIDE_SCREEN_QUERY } from '@/hooks/use-media-query.constants'
import { SessionComposer } from '../chat/components/session-composer'
import { SessionConversation } from '../chat/components/session-conversation'
import { useSessionChat } from '../chat/hooks/use-session-chat'
import { DocumentPanel, DocumentTabs, DocumentTabsFullWidth } from '../documents/components/document-panel'
import { useOpenDocuments } from '../documents/hooks/use-open-documents'
import type { SessionComposerState, SessionChatState } from '../chat/chat.types'
import { CRUMBS } from '../sessions.constants'
import type { DocumentAnnouncement } from '../sessions.types'
import { SessionMenu } from './session-menu'
import { StatusBadge } from './status-badge'

function composerState(session: SessionDetail, chat: SessionChatState): SessionComposerState {
  if (session.archivedAt) return 'archived'
  if (session.userMessageCount >= session.messageLimit) return 'limit'
  if (chat.stopping) return 'stopping'
  if (chat.canStop) return 'stoppable'
  return chat.busy || chat.waiting ? 'busy' : 'open'
}

export function SessionView({ session, fresh }: { session: SessionDetail; fresh: boolean }) {
  return <SessionScreen session={session} chat={useSessionChat(session, fresh)} />
}

// The session page around a conversation, wherever it comes from.
export function SessionScreen({ session, chat }: { session: SessionDetail; chat: SessionChatState }) {
  const wide = useMediaQuery(WIDE_SCREEN_QUERY)
  const outputs = useOpenDocuments(chat.messages)

  // Open by default beside the chat on wide screens; elsewhere a card or the header's button opens it over the page.
  const [panelOpen, setPanelOpen] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)
  const showing = wide ? panelOpen : sheetOpen

  function openPanel() {
    if (wide) setPanelOpen(true)
    else setSheetOpen(true)
  }

  function openDocument(document: DocumentAnnouncement) {
    outputs.open(document)
    openPanel()
  }

  const working = chat.busy || chat.waiting

  const panelProps = {
    sessionId: session.id,
    tab: outputs.tab,
    documents: outputs.documents,
    onTabChange: outputs.changeTab,
  }

  return (
    <SessionFrame>
      <SessionBody>
        <SessionChat aria-label="Session">
          <PageHeader
            floating
            title={session.title}
            badge={<StatusBadge status={working ? 'working' : session.status} />}
            crumbs={CRUMBS}
            actions={
              <>
                {showing ? null : <OutputPanelOpen onClick={openPanel} />}
                <SessionMenu sessionId={session.id} archived={Boolean(session.archivedAt)} />
              </>
            }
          />
          <SessionConversation
            messages={chat.messages}
            working={working}
            error={chat.error}
            activeDocumentId={showing ? (outputs.shown?.id ?? null) : null}
            onOpenDocument={openDocument}
            onRetry={chat.retry}
          />
          <SessionChatFooter>
            <SessionComposer
              key={chat.unsent?.key}
              state={composerState(session, chat)}
              messageLimit={session.messageLimit}
              draft={chat.unsent?.text}
              onSend={chat.send}
              onStop={chat.stop}
            />
          </SessionChatFooter>
        </SessionChat>
        {wide && panelOpen ? (
          <SessionAside aria-label="Output">
            <DocumentPanel
              {...panelProps}
              bar={
                <>
                  <DocumentTabs />
                  <OutputPanelClose onClick={() => setPanelOpen(false)} />
                </>
              }
            />
          </SessionAside>
        ) : null}
      </SessionBody>
      <OutputSheet open={!wide && sheetOpen} onOpenChange={setSheetOpen}>
        <OutputSheetHeader>
          <OutputSheetClose onClick={() => setSheetOpen(false)} />
          <OutputSheetTitle>{session.title}</OutputSheetTitle>
          <OutputSheetSpacer />
        </OutputSheetHeader>
        <DocumentPanel
          {...panelProps}
          bar={<DocumentTabsFullWidth />}
        />
      </OutputSheet>
    </SessionFrame>
  )
}
