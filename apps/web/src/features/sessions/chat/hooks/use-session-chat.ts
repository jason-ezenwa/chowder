import { Chat, useChat } from '@ai-sdk/react'
import {
  isOneOf,
  SESSION_ERROR_CODES,
  type ChatResponse,
  type MonthlyMessageLimitError,
  type UsageCount,
} from '@chowder/contracts'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  APICallError,
  DefaultChatTransport,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type UIMessage,
} from 'ai'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { asUIMessages, messageBlocks, messageText, withLatestPage } from '../../session-parts'
import { chatQueryOptions, fetchEarlierMessages, stopTurn } from '../../sessions-api'
import { SESSION_QUERY_KEYS, TURNS_URL } from '../../sessions.constants'
import { CONFIRM_FAILED, EARLIER_FAILED, REFUSED_TURN_CODES } from '../chat.constants'
import type { ChatErrorCode, EarlierPages, SessionChatState, TurnErrorCode, UnsentDraft } from '../chat.types'

// The parsed body of a refused request, if it has one.
function responseBody(error: Error | undefined): Record<string, unknown> | null {
  if (!APICallError.isInstance(error) || !error.responseBody) return null

  try {
    const body: unknown = JSON.parse(error.responseBody)
    return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

// A refused request carries its code in the response; a turn that failed while streaming, as the error's text.
function errorCode(error: Error | undefined): TurnErrorCode | null {
  // A lost connection isn't a failed turn: the server finishes the reply, and the chat query shows it.
  if (!error || error instanceof TypeError) return null
  if (!APICallError.isInstance(error)) return isOneOf(SESSION_ERROR_CODES, error.message) ? error.message : 'failed'
  const code = responseBody(error)?.code
  return isOneOf(SESSION_ERROR_CODES, code) ? code : 'failed'
}

// The usage a turn refused at the monthly limit reported.
function refusedUsage(error: Error | undefined): UsageCount | null {
  const body: Partial<Record<keyof MonthlyMessageLimitError, unknown>> | null = responseBody(error)
  if (body?.code !== 'monthly-message-limit') return null
  const { used, limit, resetsAt } = body
  if (typeof used !== 'number' || typeof limit !== 'number' || typeof resetsAt !== 'string') return null
  return { used, limit, resetsAt }
}

// At the limit or already answered: the composer and the chat query show the real state.
// A turn running elsewhere shows as working; once it has stopped, the refused message is back to send again.
function visibleError(code: TurnErrorCode | null, working: boolean): ChatErrorCode | null {
  if (code === 'turn-running') return working ? null : 'not-sent'
  return code === 'failed' ? code : null
}

// The answer the latest reply carries for its pending call, once the user gave it.
function approvalAnswer(message: UIMessage): { id: string; approved: boolean } | null {
  for (const part of message.parts) {
    if (isToolUIPart(part) && part.state === 'approval-responded') return { id: part.approval.id, approved: part.approval.approved }
  }

  return null
}

// The reply with each answered call that hasn't run waiting on the user again.
function reopenApprovals(message: UIMessage): UIMessage {
  return {
    ...message,
    parts: message.parts.map((part) =>
      isToolUIPart(part) && part.state === 'approval-responded' ? { ...part, state: 'approval-requested' as const, approval: { id: part.approval.id } } : part,
    ),
  }
}

// The server keeps the history, so a turn sends only the new message, the answer to the order card, or
// nothing when it should answer the stored unanswered one.
function createTransport() {
  return new DefaultChatTransport<UIMessage>({
    api: TURNS_URL,
    credentials: 'include',
    prepareSendMessagesRequest: ({ messages, trigger }) => {
      const last = messages.at(-1)
      if (trigger === 'regenerate-message' || !last) return { body: {} }

      if (last.role === 'assistant') {
        const approval = approvalAnswer(last)
        return { body: approval ? { approval } : {} }
      }

      return { body: { message: { id: last.id, text: messageText(last) } } }
    },
  })
}

// Seeded from the chat's latest page; takes in replies written elsewhere as the chat query brings them. Earlier
// pages sit apart, above the live chat, so loading one never touches a streaming reply. `fresh`: fetched since opening.
export function useSessionChat(stored: ChatResponse, fresh: boolean): SessionChatState {
  const queryClient = useQueryClient()

  const [unsent, setUnsent] = useState<UnsentDraft | null>(null)
  // Set while the server drops a stopped reply, then until the next send or retry.
  const [stopState, setStopState] = useState<'stopping' | 'stopped' | null>(null)
  // The pages loaded before `above`, the live chat's first message, oldest first.
  const [earlier, setEarlier] = useState<EarlierPages>({ messages: [], available: stored.hasEarlier, above: stored.messages[0]?.id })
  const storedIds = useMemo(() => new Set(stored.messages.map((message) => message.id)), [stored.messages])

  const refreshChat = () => queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEYS.chat })

  // Asks the server, since the chat keeps its handlers from the first render and the cache may lag.
  const isStored = async (messageId: string) => {
    const current = await queryClient.fetchQuery({ ...chatQueryOptions(), staleTime: 0 })
    return current.messages.some((message) => message.id === messageId)
  }

  const [instance] = useState(() => {
    const created: Chat<UIMessage> = new Chat<UIMessage>({
      messages: asUIMessages(stored.messages),
      transport: createTransport(),
      // Confirming an order carries the reply on, so the agent says how it went.
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
      // The reply is saved by the time the stream ends, so the chat and its usage are current.
      onFinish: () => void refreshChat(),
      // A refused turn never stored the message, so it goes back to the composer.
      onError: async (error) => {
        const code = errorCode(error)

        // The server took the declined message back, so the chat drops it and its empty reply.
        if (code === 'reply-declined') {
          const declined = created.messages.findLast((message) => message.role === 'user')
          if (!declined) return
          created.messages = created.messages.slice(0, created.messages.indexOf(declined))
          setUnsent({ text: messageText(declined), key: declined.id, declined: true })
          return
        }

        const last = created.messages.at(-1)

        // A Confirm the server didn't take puts the card back, to tap again; the server's copy wins once it loads.
        if (last?.role === 'assistant' && approvalAnswer(last)) {
          created.messages = [...created.messages.slice(0, -1), reopenApprovals(last)]
          setTimeout(() => created.clearError(), 0)
          if (code) toast.error(CONFIRM_FAILED)
          void refreshChat()
          return
        }

        const refused = (!code || REFUSED_TURN_CODES.has(code)) && last?.role === 'user'

        if (!refused) {
          // Neither a reply cut short by a lost connection nor an empty one stays; the stored one takes its place.
          if (last?.role === 'assistant' && (!code || messageBlocks(last).length === 0)) created.messages = created.messages.slice(0, -1)
          void refreshChat()
          return
        }

        if (await isStored(last.id).catch(() => true)) return
        if (created.messages.at(-1)?.id !== last.id) return
        created.messages = created.messages.slice(0, -1)
        setUnsent({ text: messageText(last), key: last.id })
      },
    })

    return created
  })

  // Draws the streaming reply at most every other frame, so a long thread stays smooth.
  const chat = useChat<UIMessage>({ chat: instance, throttle: 32 })

  const idle = (chat.status === 'ready' || chat.status === 'error') && stopState !== 'stopping'
  const { messages, regenerate, setMessages, clearError, addToolApprovalResponse } = chat
  const canStart = stored.status === 'ready'

  // Takes the latest page once it has caught up with the chat, so an idle chat never loses a reply it
  // already shows. If more arrived elsewhere than a page holds, the page starts the chat over.
  const synced = useRef(stored.messages)

  useEffect(() => {
    if (!idle || stored.messages === synced.current) return
    const next = withLatestPage(messages, asUIMessages(stored.messages))
    if (!next) return
    synced.current = stored.messages
    // A page that only confirms what's shown, such as the message of a failed turn, leaves its error up.
    const moved = next.length !== messages.length || next.some((message, index) => message.id !== messages[index]?.id)
    setMessages(next)
    if (moved) clearError()
  }, [idle, stored.messages, messages, setMessages, clearError])

  // Pages loaded above another first message no longer join on, as when the latest page started the chat over.
  const shownEarlier = earlier.above === messages[0]?.id ? earlier : { messages: [], available: stored.hasEarlier, above: messages[0]?.id }

  const loadEarlier = useMutation({
    mutationFn: ({ before }: { before: string; above: string | undefined }) => fetchEarlierMessages(before),
    onSuccess: (page, { above }) =>
      setEarlier((current) => ({
        messages: [...asUIMessages(page.messages), ...(current.above === above ? current.messages : [])],
        available: page.hasEarlier,
        above,
      })),
    onError: () => toast.error(EARLIER_FAILED),
  })

  const code = errorCode(chat.error)

  // A stored message left unanswered can be retried, once a fresh fetch shows it still is.
  const last = messages.at(-1)
  const stalled = fresh && idle && canStart && last?.role === 'user' && storedIds.has(last.id)

  // A reply that landed before the stop reached the server isn't a stopped one.
  const stopped = stopState === 'stopped' && stored.messages.at(-1)?.role !== 'assistant'

  const error: ChatErrorCode | null = stopped
    ? 'stopped'
    : unsent?.declined
      ? 'declined'
      : (visibleError(code, stored.status === 'working') ?? (stalled ? 'unanswered' : null))

  const atLimit = stored.usage.used >= stored.usage.limit ? stored.usage : null
  // A refusal closes the composer before the chat query catches up, until the query shows a new month.
  const refused = refusedUsage(chat.error)

  return {
    messages: shownEarlier.messages.length > 0 ? [...shownEarlier.messages, ...messages] : messages,
    busy: !idle,
    // A turn the server is running that this page didn't start.
    waiting: idle && stored.status === 'working',
    error,
    // A message the server refused, to put back in the composer.
    unsent,
    limit: refused?.resetsAt === stored.usage.resetsAt ? refused : atLimit,
    send: (text: string) => {
      setUnsent(null)
      setStopState(null)
      // The server kept none of a stopped reply, so the chat drops it too.
      if (stopped && messages.at(-1)?.role === 'assistant') setMessages(messages.slice(0, -1))
      void chat.sendMessage({ text })
    },
    // Reruns the stored unanswered message without resending it.
    retry: () => {
      setStopState(null)
      void regenerate()
    },
    confirmOrder: (approvalId: string) => {
      setStopState(null)
      void addToolApprovalResponse({ id: approvalId, approved: true })
    },
    // Only once the reply streams: by then the server has stored the message and can stop its turn.
    canStop: chat.status === 'streaming' && stopState === null,
    stopping: stopState === 'stopping',
    // Ends the stream here and the turn on the server, which keeps none of the reply.
    // If the server can't stop it, the turn runs on and the page waits for its reply.
    stop: async () => {
      const messageId = messages.findLast((message) => message.role === 'user')?.id
      if (!messageId) return
      setStopState('stopping')
      void chat.stop()

      const confirmed = await stopTurn(messageId).then(
        () => true,
        () => false,
      )

      const askedAt = Date.now()
      await refreshChat()

      // A stop whose answer was lost may still have ended the turn: a fresh read with nothing running and no reply means stopped.
      const read = queryClient.getQueryState(chatQueryOptions().queryKey)
      const current = read && read.dataUpdatedAt >= askedAt ? read.data : undefined
      const ended = current?.status === 'ready' && current.messages.at(-1)?.role === 'user'
      setStopState(confirmed || ended ? 'stopped' : null)
    },
    earlier: {
      available: shownEarlier.available,
      loading: loadEarlier.isPending,
      load: () => {
        const oldest = shownEarlier.messages[0] ?? messages[0]
        if (oldest && !loadEarlier.isPending) loadEarlier.mutate({ before: oldest.id, above: messages[0]?.id })
      },
    },
  }
}
