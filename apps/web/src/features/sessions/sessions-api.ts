import type { ChatMessagesPage, ChatResponse, DocumentKind, DocumentResponse } from '@chowder/contracts'
import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api/api-fetch'
import { API_BASE_URL } from '@/lib/api/base-url'
import { SESSION_QUERY_KEYS, TURN_POLL_INTERVAL_MS } from './sessions.constants'

// Absolute: the chat transport calls fetch itself, without apiFetch's base URL.
export const TURNS_URL = `${API_BASE_URL}/api/chat/turns`

// The chat and its latest page. `pollWhileWorking` keeps asking while a turn started elsewhere
// runs, so the reply shows once it lands.
export function chatQueryOptions(pollWhileWorking = false) {
  return queryOptions({
    queryKey: SESSION_QUERY_KEYS.chat,
    queryFn: () => apiFetch<ChatResponse>('/api/chat'),
    refetchInterval: (query) =>
      pollWhileWorking && query.state.data?.status === 'working' ? TURN_POLL_INTERVAL_MS : false,
  })
}

// The page of messages before `messageId`, oldest first.
export function fetchEarlierMessages(messageId: string): Promise<ChatMessagesPage> {
  return apiFetch<ChatMessagesPage>(`/api/chat/messages?${new URLSearchParams({ before: messageId }).toString()}`)
}

// A saved document in the chat. It never changes, so it is fetched once.
export function documentQueryOptions<Kind extends DocumentKind>(kind: Kind, documentId: string) {
  return queryOptions({
    queryKey: SESSION_QUERY_KEYS.document(kind, documentId),
    queryFn: () =>
      apiFetch<Extract<DocumentResponse, { kind: Kind }>>(`/api/chat/documents/${kind}/${encodeURIComponent(documentId)}`),
    staleTime: Infinity,
  })
}

// Stops the turn answering `messageId`. Resolves once the server has dropped its reply and released the chat.
export function stopTurn(messageId: string): Promise<void> {
  return apiFetch<void>('/api/chat/turns/stop', { method: 'POST', body: JSON.stringify({ messageId }) })
}
