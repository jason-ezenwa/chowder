import type {
  DocumentResponse,
  NoteDocumentResponse,
  SavedDocumentRef,
  SessionDetail,
  SessionMessage,
  SessionSummary,
} from '@chowder/contracts'
import type { UIMessageChunk } from 'ai'
import { http, HttpResponse } from 'msw'
import { apiUrl } from '@/test/integration/handlers'
import { server } from '@/test/integration/server'

export const SESSION_ID = 'session-abc'
export const NOTE_ID = 'note-1'
export const FIRST_MESSAGE = 'Help me plan a launch for next week.'

export function summary(overrides: Partial<SessionSummary> = {}): SessionSummary {
  return {
    id: SESSION_ID,
    title: 'Plan the launch',
    status: 'ready',
    archivedAt: null,
    createdAt: '2026-11-22T10:00:00.000Z',
    ...overrides,
  }
}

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

export function detail(overrides: Partial<SessionDetail> = {}): SessionDetail {
  return {
    id: SESSION_ID,
    title: 'Plan the launch',
    status: 'ready',
    archivedAt: null,
    userMessageCount: 1,
    messageLimit: 40,
    messages: [userMessage('msg-1', FIRST_MESSAGE), noteReplyMessage()],
    ...overrides,
  }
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

// `documentReads` holds the id of every document fetched, in order.
type Recorded = { turns: unknown[]; patches: unknown[]; sessionReads: number; documentReads: string[] }

// One in-memory session; a turn appends its reply as the server saves it. `documents` are served by
// id, other note ids get the default note, and `holdFinish` is passed to uiStream.
export function serveSession(
  initial: SessionDetail,
  turnChunks: UIMessageChunk[] = noteTurnChunks(),
  documents: DocumentResponse[] = [],
  holdFinish?: Promise<void>,
): Recorded {
  let session = initial
  const recorded: Recorded = { turns: [], patches: [], sessionReads: 0, documentReads: [] }

  server.use(
    http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
      recorded.sessionReads += 1
      return HttpResponse.json(session)
    }),
    http.get(apiUrl('/api/sessions'), ({ request }) => {
      const archived = new URL(request.url).searchParams.get('archived') === 'true'

      const items = Boolean(session.archivedAt) === archived
        ? [summary({ title: session.title, archivedAt: session.archivedAt, status: session.status })]
        : []

      return HttpResponse.json({ items, nextCursor: null })
    }),
    http.patch(apiUrl(`/api/sessions/${SESSION_ID}`), async ({ request }) => {
      const body = (await request.json()) as { archived: boolean }
      recorded.patches.push(body)
      session = { ...session, archivedAt: body.archived ? '2026-11-24T10:00:00.000Z' : null }
      return HttpResponse.json(summary({ archivedAt: session.archivedAt }))
    }),
    http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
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

      session = {
        ...session,
        userMessageCount: session.userMessageCount + sent.length,
        messages: [...session.messages, ...sent, reply],
      }

      return uiStream(turnChunks, holdFinish)
    }),
    http.get(apiUrl(`/api/sessions/${SESSION_ID}/documents/:kind/:documentId`), ({ params }) => {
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
