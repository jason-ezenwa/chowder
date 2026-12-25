import {
  SESSION_LIMITS,
  type ChatResponse,
  type ChowdeckConnectReason,
  type Meal,
  type SessionMessage,
} from '@chowder/contracts'
import type { UIMessageChunk } from 'ai'
import { http, HttpResponse } from 'msw'
import { apiUrl } from '@/test/integration/handlers'
import { emptyChat } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

export const SESSION_ID = 'session-abc'
export const FIRST_MESSAGE = 'Help me plan a launch for next week.'

export function userMessage(id: string, text: string): SessionMessage {
  return { id, role: 'user', parts: [{ type: 'text', text }] }
}

export const SEARCH_METADATA = {
  icon: 'storefront',
  active: 'Searching restaurants',
  done: 'Searched restaurants',
  failed: "Couldn't search restaurants",
}

// What a searching reply says after the search.
export const REPLY_TEXT = 'Found three spots near you.'

// A stored reply that searched restaurants, then said `text`.
export function searchReplyMessage(id = 'msg-reply', text = REPLY_TEXT): SessionMessage {
  return {
    id,
    role: 'assistant',
    parts: [
      { type: 'step-start' },
      { type: 'tool-search_restaurants', toolCallId: `${id}-search`, state: 'output-available', input: {}, output: { ok: true }, toolMetadata: SEARCH_METADATA },
      { type: 'step-start' },
      { type: 'text', text, state: 'done' },
    ],
  }
}

export const CHOWDECK_PHOTO = 'https://files.chowdeck.com/menu/jollof-bowl.jpg'

export function meal(overrides: Partial<Meal> = {}): Meal {
  return {
    title: 'Grilled chicken jollof bowl',
    restaurant: 'Ember & Leaf',
    price: 420000,
    image: CHOWDECK_PHOTO,
    vendorId: 11,
    itemId: 21,
    ...overrides,
  }
}

const RECOMMEND_METADATA = { icon: 'bowl', active: 'Picking dishes', done: 'Picked dishes', failed: "Couldn't pick dishes" }
const CONNECT_METADATA = { icon: 'plug', active: 'Checking Chowdeck', done: 'Checked Chowdeck', failed: "Couldn't check Chowdeck" }
const PLAN_METADATA = { icon: 'calendar', active: 'Saving your meal plan', done: 'Saved your meal plan', failed: "Couldn't save your meal plan" }

// A stored reply that ran one tool, then said `text`.
function toolReplyMessage(id: string, tool: string, input: unknown, output: unknown, toolMetadata: unknown, text: string): SessionMessage {
  return {
    id,
    role: 'assistant',
    parts: [
      { type: 'step-start' },
      { type: `tool-${tool}`, toolCallId: `${id}-${tool}`, state: 'output-available', input, output, toolMetadata },
      { type: 'step-start' },
      { type: 'text', text, state: 'done' },
    ],
  }
}

export function recommendReplyMessage(meals: Meal[], id = 'msg-recommend'): SessionMessage {
  return toolReplyMessage(id, 'recommend_meals', { meals }, { ok: true }, RECOMMEND_METADATA, 'Which one should I go for?')
}

export function connectReplyMessage(reason: ChowdeckConnectReason, id = 'msg-connect'): SessionMessage {
  return toolReplyMessage(id, 'show_chowdeck_connect', { reason }, { ok: true }, CONNECT_METADATA, 'I need Chowdeck for that.')
}

export function planReplyMessage(plan: { weekOf: string; total: number }, id = 'msg-plan'): SessionMessage {
  return toolReplyMessage(id, 'save_meal_plan', {}, { ok: true, plan }, PLAN_METADATA, 'Your week is planned.')
}

// The chat as the server keeps it: its whole history, of which GET /chat sends the latest page.
export type StoredChat = Omit<ChatResponse, 'hasEarlier'>

export function storedChat(overrides: Partial<StoredChat> = {}): StoredChat {
  return {
    ...emptyChat(),
    id: SESSION_ID,
    messages: [userMessage('msg-1', FIRST_MESSAGE), searchReplyMessage()],
    ...overrides,
  }
}

// GET /chat's answer for `chat`: its latest page, oldest first.
export function chatResponse(chat: StoredChat): ChatResponse {
  const start = Math.max(0, chat.messages.length - SESSION_LIMITS.chatPageSize)
  return { ...chat, messages: chat.messages.slice(start), hasEarlier: start > 0 }
}

// `count` messages taking turns between the user and the agent, `msg-1` first.
export function history(count: number): SessionMessage[] {
  return Array.from({ length: count }, (_, index) => {
    const id = `msg-${index + 1}`
    return index % 2 === 0 ? userMessage(id, `Question ${index + 1}`) : { id, role: 'assistant', parts: [{ type: 'text', text: `Answer ${index + 1}` }] }
  })
}

// The chunks a turn streams: it searches restaurants, then says `text`.
export function searchTurnChunks(messageId = 'msg-streamed', text = REPLY_TEXT): UIMessageChunk[] {
  return [
    { type: 'start', messageId },
    { type: 'start-step' },
    { type: 'tool-input-available', toolCallId: 'call-search', toolName: 'search_restaurants', input: {}, toolMetadata: SEARCH_METADATA },
    { type: 'tool-output-available', toolCallId: 'call-search', output: { ok: true } },
    { type: 'finish-step' },
    { type: 'start-step' },
    { type: 'text-start', id: 'text-1' },
    { type: 'text-delta', id: 'text-1', delta: text },
    { type: 'text-end', id: 'text-1' },
    { type: 'finish-step' },
    { type: 'finish' },
  ]
}

const STREAM_HEADERS = { 'Content-Type': 'text/event-stream', 'x-vercel-ai-ui-message-stream': 'v1' }

// An AI SDK UI message stream, as the turns endpoint sends it. With `holdFinish`, the
// reply stays open before its `finish` chunk until the promise settles.
export function uiStream(chunks: UIMessageChunk[], holdFinish?: Promise<void>) {
  const encoder = new TextEncoder()

  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const chunk of chunks) {
        if (chunk.type === 'finish' && holdFinish) await holdFinish
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))
      }

      controller.enqueue(encoder.encode('data: [DONE]\n\n'))
      controller.close()
    },
  })

  return new HttpResponse(body, { headers: STREAM_HEADERS })
}

// A turn still running: sends `chunks`, then stays open until the client goes away.
export function openUiStream(chunks: UIMessageChunk[]) {
  const encoder = new TextEncoder()

  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))
    },
  })

  return new HttpResponse(body, { headers: STREAM_HEADERS })
}

// A turn whose connection drops after `chunks`, as when a phone suspends the app.
export function droppedUiStream(chunks: UIMessageChunk[]) {
  const encoder = new TextEncoder()
  const pending = chunks.map((chunk) => encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`))

  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      const next = pending.shift()
      if (next) controller.enqueue(next)
      else controller.error(new TypeError('Load failed'))
    },
  })

  return new HttpResponse(body, { headers: STREAM_HEADERS })
}

// `earlierReads` holds each `before` asked for, in order.
type Recorded = { turns: unknown[]; chatReads: number; earlierReads: string[] }

// One in-memory chat; a turn appends its reply as the server saves it, and creates the chat if it is new.
// `holdFinish` is passed to uiStream.
export function serveChat(initial: StoredChat, turnChunks: UIMessageChunk[] = searchTurnChunks(), holdFinish?: Promise<void>): Recorded {
  let chat = initial
  const recorded: Recorded = { turns: [], chatReads: 0, earlierReads: [] }

  server.use(
    http.get(apiUrl('/api/chat'), () => {
      recorded.chatReads += 1
      return HttpResponse.json(chatResponse(chat))
    }),
    http.get(apiUrl('/api/chat/messages'), ({ request }) => {
      const before = new URL(request.url).searchParams.get('before') ?? ''
      recorded.earlierReads.push(before)
      const end = chat.messages.findIndex((message) => message.id === before)
      const start = Math.max(0, end - SESSION_LIMITS.chatPageSize)
      return HttpResponse.json({ messages: chat.messages.slice(start, end), hasEarlier: start > 0 })
    }),
    http.post(apiUrl('/api/chat/turns'), async ({ request }) => {
      const body = (await request.json()) as { message?: { id: string; text: string } }
      recorded.turns.push(body)
      const sent = body.message ? [userMessage(body.message.id, body.message.text)] : []

      // Saved as streamed: same id, same text.
      const start = turnChunks.find((chunk) => chunk.type === 'start')
      const text = turnChunks.flatMap((chunk) => (chunk.type === 'text-delta' ? [chunk.delta] : [])).join('')
      const reply = searchReplyMessage(start?.messageId ?? `reply-${recorded.turns.length}`, text || REPLY_TEXT)

      chat = {
        ...chat,
        id: SESSION_ID,
        usage: { ...chat.usage, used: chat.usage.used + sent.length },
        messages: [...chat.messages, ...sent, reply],
      }

      return uiStream(turnChunks, holdFinish)
    }),
  )

  return recorded
}
