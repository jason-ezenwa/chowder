import { APP_CONFIG, type ChatResponse } from '@chowder/contracts'
import { useState } from 'react'
import { OutputPanelClose, OutputPanelOpen } from '@/components/session/output-panel'
import { SessionChat, SessionChatActions, SessionChatEarlier, SessionChatFooter } from '@/components/session/session-chat'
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
import { usePrefill } from '../chat/hooks/use-prefill'
import { useSessionChat } from '../chat/hooks/use-session-chat'
import type { SessionChatState, SessionComposerState } from '../chat/chat.types'
import { DocumentPanel, DocumentTabs, DocumentTabsFullWidth } from '../documents/components/document-panel'
import { useOpenDocuments } from '../documents/hooks/use-open-documents'
import { ChatEmpty } from '../empty/components/chat-empty'
import type { DocumentAnnouncement } from '../sessions.types'

function composerState(chat: SessionChatState): SessionComposerState {
  if (chat.limit) return 'limit'
  if (chat.stopping) return 'stopping'
  if (chat.canStop) return 'stoppable'
  return chat.busy || chat.waiting ? 'busy' : 'open'
}

// The user's one chat: ChatEmpty until the first message, then the conversation with the documents it saved.
export function ChatView({ stored, fresh }: { stored: ChatResponse; fresh: boolean }) {
  const chat = useSessionChat(stored, fresh)
  const [prefill, clearPrefill] = usePrefill()
  const wide = useMediaQuery(WIDE_SCREEN_QUERY)
  const outputs = useOpenDocuments(chat.messages)

  // Open by default beside the chat on wide screens; elsewhere a card or the floating button opens it over the page.
  const [panelOpen, setPanelOpen] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)
  const showing = wide ? panelOpen : sheetOpen
  const empty = chat.messages.length === 0

  function openPanel() {
    if (wide) setPanelOpen(true)
    else setSheetOpen(true)
  }

  function openDocument(document: DocumentAnnouncement) {
    outputs.open(document)
    openPanel()
  }

  function send(text: string) {
    clearPrefill()
    chat.send(text)
  }

  const working = chat.busy || chat.waiting
  // A message the server refused goes back in the composer, ahead of any prefill.
  const draft = chat.unsent ?? prefill

  const panelProps = {
    sessionId: stored.id,
    tab: outputs.tab,
    documents: outputs.documents,
    onTabChange: outputs.changeTab,
  }

  return (
    <SessionFrame>
      <SessionBody>
        <SessionChat aria-label="Chat">
          {empty ? (
            <ChatEmpty disabled={working || Boolean(chat.limit)} onSend={send} />
          ) : (
            <>
              {chat.earlier.available ? <SessionChatEarlier loading={chat.earlier.loading} onClick={chat.earlier.load} /> : null}
              {showing ? null : (
                <SessionChatActions>
                  <OutputPanelOpen onClick={openPanel} />
                </SessionChatActions>
              )}
              <SessionConversation
                messages={chat.messages}
                working={working}
                error={chat.error}
                activeDocumentId={showing ? (outputs.shown?.id ?? null) : null}
                onOpenDocument={openDocument}
                onRetry={chat.retry}
              />
            </>
          )}
          <SessionChatFooter>
            <SessionComposer
              key={draft?.key}
              state={composerState(chat)}
              limit={chat.limit}
              draft={draft?.text}
              focus={draft === prefill && prefill !== null}
              placeholder={empty ? `Message ${APP_CONFIG.agent.name}` : 'Reply'}
              onSend={send}
              onStop={chat.stop}
            />
          </SessionChatFooter>
        </SessionChat>
        {wide && panelOpen && !empty ? (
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
          <OutputSheetTitle>Outputs</OutputSheetTitle>
          <OutputSheetSpacer />
        </OutputSheetHeader>
        <DocumentPanel {...panelProps} bar={<DocumentTabsFullWidth />} />
      </OutputSheet>
    </SessionFrame>
  )
}
