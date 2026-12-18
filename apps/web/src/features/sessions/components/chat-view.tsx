import { APP_CONFIG } from '@chowder/contracts'
import { SessionChat, SessionChatEarlier, SessionChatFooter } from '@/components/session/session-chat'
import { SessionBody, SessionFrame, SessionHeader } from '@/components/session/session-layout'
import { SessionComposer } from '../chat/components/session-composer'
import { SessionConversation } from '../chat/components/session-conversation'
import { usePrefill } from '../chat/hooks/use-prefill'
import { useSessionChat } from '../chat/hooks/use-session-chat'
import type { SessionChatState, SessionComposerState } from '../chat/chat.types'
import { ChatEmpty } from '../empty/components/chat-empty'
import type { ChatViewProps } from '../sessions.types'

function composerState(chat: SessionChatState): SessionComposerState {
  if (chat.limit) return 'limit'
  if (chat.stopping) return 'stopping'
  if (chat.canStop) return 'stoppable'
  return chat.busy || chat.waiting ? 'busy' : 'open'
}

// The user's one chat: ChatEmpty until the first message, then the conversation.
export function ChatView({ stored, fresh }: ChatViewProps) {
  const chat = useSessionChat(stored, fresh)
  const [prefill, clearPrefill] = usePrefill()

  const empty = chat.messages.length === 0

  function send(text: string) {
    clearPrefill()
    chat.send(text)
  }

  const working = chat.busy || chat.waiting
  // A message the server refused goes back in the composer, ahead of any prefill.
  const draft = chat.unsent ?? prefill

  return (
    <SessionFrame>
      <SessionHeader>{APP_CONFIG.name}</SessionHeader>
      <SessionBody>
        <SessionChat aria-label="Chat">
          {empty ? (
            <ChatEmpty disabled={working || Boolean(chat.limit)} onSend={send} />
          ) : (
            <SessionConversation
              messages={chat.messages}
              working={working}
              error={chat.error}
              onRetry={chat.retry}
              onConfirmOrder={chat.confirmOrder}
              earlier={chat.earlier.available ? <SessionChatEarlier loading={chat.earlier.loading} onClick={chat.earlier.load} /> : null}
            />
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
      </SessionBody>
    </SessionFrame>
  )
}
