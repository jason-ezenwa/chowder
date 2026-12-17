import {
  SESSION_LIMITS,
  type ChatResponse,
  type ChowdeckConnectReason,
  type Meal,
  type DocumentResponse,
  type NoteDocumentResponse,
  type SavedDocumentRef,
  type SessionMessage,
} from '@chowder/contracts'
import type { UIMessageChunk } from 'ai'
import { http, HttpResponse } from 'msw'
import { apiUrl } from '@/test/integration/handlers'
import { emptyChat } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

export const SESSION_ID = 'session-abc'
export const NOTE_ID = 'note-1'
export const FIRST_MESSAGE = 'Help me plan a launch for next week.'

export function userMessage(id: string, text: string): SessionMessage {
  return { id, role: 'user', parts: [{ type: 'text', text }] }
}

export const NOTE_METADATA = { icon: 'note', active: 'Saving a note', done: 'Saved a note', failed: "Couldn't save the note" }

export function noteDocument(id = NOTE_ID, name = 'Launch plan') {
  return { kind: 'note', id, name } as const satisfies SavedDocumentRef
}

// What a reply that saved `document` says after the save.
export function savedText(document: SavedDocumentRef): string {
  return `Saved ${document.name}.`
}

// A stored reply that saved a note, then said so.
export function noteReplyMessage(id = 'msg-reply', document: SavedDocumentRef = noteDocument()): SessionMessage {
  return {
    id,
    role: 'assistant',
    parts: [
      { type: 'step-start' },
      { type: 'tool-save_note', toolCallId: `${id}-save`, state: 'output-available', input: {}, output: { document }, toolMetadata: NOTE_METADATA },
      { type: 'step-start' },
      { type: 'text', text: savedText(document), state: 'done' },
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
    messages: [userMessage('msg-1', FIRST_MESSAGE), noteReplyMessage()],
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

export function note(overrides: Partial<NoteDocumentResponse> = {}): NoteDocumentResponse {
  return {
    id: NOTE_ID,
    kind: 'note',
    name: 'Launch plan',
    body: '## Monday\n\n- Draft the post\n- Book the review',
    createdAt: '2026-11-22T10:01:00.000Z',
    ...overrides,
  }
}

// The chunks a turn streams: it saves a note, then says so.
export function noteTurnChunks(document: SavedDocumentRef = noteDocument(), messageId = 'msg-streamed'): UIMessageChunk[] {
  return [
    { type: 'start', messageId },
    { type: 'start-step' },
    { type: 'tool-input-available', toolCallId: 'call-save', toolName: 'save_note', input: {}, toolMetadata: NOTE_METADATA },
    { type: 'tool-output-available', toolCallId: 'call-save', output: { document } },
    { type: 'finish-step' },
    { type: 'start-step' },
    { type: 'text-start', id: 'text-1' },
    { type: 'text-delta', id: 'text-1', delta: savedText(document) },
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

// `documentReads` holds the id of every document fetched, in order; `earlierReads`, each `before` asked for.
type Recorded = { turns: unknown[]; chatReads: number; documentReads: string[]; earlierReads: string[] }

// One in-memory chat; a turn appends its reply as the server saves it, and creates the chat if it is new.
// `documents` are served by id, other note ids get the default note, and `holdFinish` is passed to uiStream.
export function serveChat(
  initial: StoredChat,
  turnChunks: UIMessageChunk[] = noteTurnChunks(),
  documents: DocumentResponse[] = [],
  holdFinish?: Promise<void>,
): Recorded {
  let chat = initial
  const recorded: Recorded = { turns: [], chatReads: 0, documentReads: [], earlierReads: [] }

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

      // Saved as streamed: same id, same document.
      const start = turnChunks.find((chunk) => chunk.type === 'start')

      const output = turnChunks.find(
        (chunk): chunk is Extract<UIMessageChunk, { type: 'tool-output-available' }> =>
          chunk.type === 'tool-output-available' && typeof chunk.output === 'object' && chunk.output !== null && 'document' in chunk.output,
      )

      const document = (output?.output as { document: SavedDocumentRef } | undefined)?.document
      const reply = noteReplyMessage(start?.messageId ?? `reply-${recorded.turns.length}`, document)

      chat = {
        ...chat,
        id: SESSION_ID,
        usage: { ...chat.usage, used: chat.usage.used + sent.length },
        messages: [...chat.messages, ...sent, reply],
      }

      return uiStream(turnChunks, holdFinish)
    }),
    http.get(apiUrl('/api/chat/documents/:kind/:documentId'), ({ params }) => {
      const id = String(params.documentId)
      recorded.documentReads.push(id)

      const found = documents.find((document) => document.kind === params.kind && document.id === id)
      if (found) return HttpResponse.json(found)
      if (params.kind === 'note' && id.startsWith('note-')) return HttpResponse.json(note({ id }))
      return HttpResponse.json({ statusCode: 404, message: 'Not found' }, { status: 404 })
    }),
  )

  return recorded
}
