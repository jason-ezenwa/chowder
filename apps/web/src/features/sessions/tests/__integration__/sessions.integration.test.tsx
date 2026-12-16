import { APP_CONFIG } from '@chowder/contracts'
import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { setViewport } from '@/test/integration/viewport'
import {
  detail,
  FIRST_MESSAGE,
  note,
  NOTE_METADATA,
  noteDocument,
  noteReplyMessage,
  noteTurnChunks,
  openUiStream,
  savedText,
  serveSession,
  SESSION_ID,
  summary,
  uiStream,
  userMessage,
} from './session-fixtures'

const SESSION_PATH = `/sessions/${SESSION_ID}`
const REPLY_TEXT = savedText(noteDocument())
const AGENT_NAME = APP_CONFIG.agent.name

// Opens a session just started from Home, which answers its first message itself.
const openStartedSession = () => renderRoute(SESSION_PATH, { startTurn: true })

// A session right after creation: the first message, not answered yet.
function freshSession(text = FIRST_MESSAGE) {
  return detail({ title: text, messages: [userMessage('msg-1', text)] })
}

describe('Chat: starting a chat (integration)', () => {
  it('starts a chat from its first message and streams the first turn to a saved note', async () => {
    setViewport('desktop')
    signInAs()
    const created: unknown[] = []

    server.use(
      http.post(apiUrl('/api/sessions'), async ({ request }) => {
        created.push(await request.json())
        return HttpResponse.json({ id: SESSION_ID }, { status: 201 })
      }),
    )

    const recorded = serveSession(freshSession())
    const router = renderRoute('/chat')

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), FIRST_MESSAGE)
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(SESSION_PATH)
    expect(created).toEqual([{ message: FIRST_MESSAGE }])
    // The stored first message is answered once, with no message resent.
    expect(recorded.turns).toEqual([{}])
    expect(screen.getByRole('button', { name: 'Open note: Launch plan' })).toBeInTheDocument()
    // The panel is open by default on desktop, on the new note.
    const panel = screen.getByRole('complementary', { name: 'Output' })
    expect(await within(panel).findByRole('article', { name: 'Note: Launch plan' })).toBeInTheDocument()
    expect(within(panel).getByText('Book the review')).toBeInTheDocument()
  })

  it('greets the person by first name and asks what they are in the mood for', async () => {
    signInAs()

    renderRoute('/chat')

    expect(await screen.findByRole('heading', { name: 'What are you in the mood for?' })).toBeInTheDocument()
    expect(await screen.findByText(/^Good (morning|afternoon|evening), Ada\.$/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Past chats' })).toHaveAttribute('href', '/sessions')
  })

  it('starts a chat from a suggestion', async () => {
    signInAs()
    const created: unknown[] = []

    server.use(
      http.post(apiUrl('/api/sessions'), async ({ request }) => {
        created.push(await request.json())
        return HttpResponse.json({ id: SESSION_ID }, { status: 201 })
      }),
    )

    serveSession(freshSession('Lunch under ₦5k'))
    const router = renderRoute('/chat')

    const suggestions = await screen.findByRole('list', { name: 'Suggestions' })
    await userEvent.click(within(suggestions).getByRole('button', { name: 'Lunch under ₦5k' }))

    await waitFor(() => expect(router.state.location.pathname).toBe(SESSION_PATH))
    expect(created).toEqual([{ message: 'Lunch under ₦5k' }])
  })

  it('keeps Send off until there is a message', async () => {
    signInAs()

    renderRoute('/chat')

    const field = await screen.findByRole('textbox', { name: 'Message' })
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()

    await userEvent.type(field, '   ')
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })

  it('shows the monthly limit with the reset date, keeping the message', async () => {
    signInAs()

    server.use(
      http.post(apiUrl('/api/sessions'), () =>
        HttpResponse.json(
          {
            statusCode: 429,
            code: 'monthly-session-limit',
            message: 'Monthly limit reached',
            used: 10,
            limit: 10,
            resetsAt: '2026-12-01T00:00:00.000Z',
          },
          { status: 429 },
        ),
      ),
    )

    const router = renderRoute('/chat')

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), `${FIRST_MESSAGE}{Enter}`)

    expect(await screen.findByText("You've used all 10 chats this month. More on December 1.")).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue(FIRST_MESSAGE)
    expect(router.state.location.pathname).toBe('/chat')
  })
})

describe('Session page (integration)', () => {
  it('sends only the new message and shows the reply', async () => {
    setViewport('desktop')
    signInAs()
    const recorded = serveSession(detail(), noteTurnChunks(noteDocument('note-2', 'Shorter plan')))
    renderRoute(SESSION_PATH)

    const composer = await screen.findByRole('textbox', { name: 'Message' })
    await waitFor(() => expect(recorded.documentReads).toHaveLength(1))
    const sessionReads = recorded.sessionReads
    await userEvent.type(composer, 'Make it shorter{Enter}')

    expect(await screen.findByText('Saved Shorter plan.')).toBeInTheDocument()
    expect(recorded.turns).toEqual([{ message: { id: expect.any(String), text: 'Make it shorter' } }])
    expect(screen.getByText('Make it shorter')).toBeInTheDocument()
    // Refreshing the session after the turn leaves documents already fetched alone.
    await waitFor(() => expect(recorded.sessionReads).toBeGreaterThan(sessionReads))
    await waitFor(() => expect(recorded.documentReads).toEqual(['note-1', 'note-2']))
  })

  it('draws the reply Markdown instead of showing its symbols', async () => {
    signInAs()
    const reply = { id: 'reply-md', role: 'assistant' as const, parts: [{ type: 'text', text: '- **Monday:** draft the post' }] }
    serveSession(detail({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    renderRoute(SESSION_PATH)

    const item = await screen.findByRole('listitem')
    expect(item).toHaveTextContent('Monday: draft the post')
    expect(within(item).getByText('Monday:').tagName).toBe('STRONG')
  })

  it('does not start a turn when the last message is already answered', async () => {
    signInAs()
    const recorded = serveSession(detail())
    renderRoute(SESSION_PATH)

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([])
  })

  it('draws tool steps from their metadata, failures with their failed text, and falls back to the gear without metadata', async () => {
    signInAs()

    const reply = {
      id: 'msg-reply',
      role: 'assistant' as const,
      parts: [
        { type: 'tool-save_note', toolCallId: 'a', state: 'output-available', input: {}, output: { note: 'Launch plan' }, toolMetadata: NOTE_METADATA },
        { type: 'tool-mystery', toolCallId: 'b', state: 'output-available', input: {}, output: {} },
        { type: 'tool-save_note', toolCallId: 'd', state: 'output-available', input: {}, output: { ok: false, note: 'Something went wrong on our side' }, toolMetadata: NOTE_METADATA },
        { type: 'tool-odd_icon', toolCallId: 'c', state: 'output-available', input: {}, output: {}, toolMetadata: { icon: 'not-an-icon', active: 'Doing', done: 'Did' } },
        { type: 'text', text: 'Done.' },
      ],
    }

    serveSession(detail({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    renderRoute(SESSION_PATH)

    await userEvent.click(await screen.findByRole('button', { name: '4 steps' }))

    expect(screen.getByText('Saved a note')).toBeInTheDocument()
    expect(screen.getByText('Launch plan')).toBeInTheDocument()
    expect(screen.getByText("Couldn't save the note")).toBeInTheDocument()
    expect(screen.getByText('Something went wrong on our side')).toBeInTheDocument()
    expect(screen.getAllByText('Worked')).toHaveLength(2)
    expect(screen.queryByText('Did')).not.toBeInTheDocument()
  })

  it('shows a lone tool step as it is, in its done text, without a step count to open', async () => {
    signInAs()

    const reply = {
      id: 'msg-reply',
      role: 'assistant' as const,
      parts: [
        { type: 'tool-save_note', toolCallId: 'a', state: 'output-available', input: {}, output: { note: 'Launch plan' }, toolMetadata: NOTE_METADATA },
        { type: 'text', text: 'Done.' },
      ],
    }

    serveSession(detail({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    renderRoute(SESSION_PATH)

    expect(await screen.findByText('Saved a note')).toBeInTheDocument()
    expect(screen.getByText('Launch plan')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1 step' })).not.toBeInTheDocument()
  })

  it('opens each note from its own card, and a new note takes over the tab as it streams in', async () => {
    setViewport('desktop')
    signInAs()
    const first = noteDocument('note-1', 'Launch plan')
    const second = noteDocument('note-2', 'Packing list')
    const shorter = noteDocument('note-3', 'Shorter plan')
    let finishTurn = () => {}

    const turnFinished = new Promise<void>((resolve) => {
      finishTurn = resolve
    })

    serveSession(
      detail({
        messages: [
          ...detail().messages,
          userMessage('msg-2', 'And a packing list'),
          noteReplyMessage('msg-3', second),
        ],
      }),
      noteTurnChunks(shorter),
      [
        note({ id: first.id, name: first.name }),
        note({ id: second.id, name: second.name, body: 'Laptop and charger.' }),
        note({ id: shorter.id, name: shorter.name, body: 'Post on Monday.' }),
      ],
      turnFinished,
    )

    renderRoute(SESSION_PATH)

    // The newest note shows first.
    const panel = await screen.findByRole('complementary', { name: 'Output' })
    expect(await within(panel).findByRole('article', { name: 'Note: Packing list' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Open note: Launch plan' }))
    expect(await within(panel).findByRole('article', { name: 'Note: Launch plan' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open note: Launch plan' })).toHaveAttribute('aria-pressed', 'true')

    // The new note shows while its reply is still streaming, even though the first was opened from its card.
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Make it shorter{Enter}')
    expect(await within(panel).findByRole('article', { name: 'Note: Shorter plan' })).toBeInTheDocument()
    expect(within(panel).getByText('Post on Monday.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open note: Shorter plan' })).toHaveAttribute('aria-pressed', 'true')
    finishTurn()

    await userEvent.click(screen.getByRole('button', { name: 'Open note: Packing list' }))
    expect(await within(panel).findByRole('article', { name: 'Note: Packing list' })).toBeInTheDocument()
    expect(within(panel).getByText('Laptop and charger.')).toBeInTheDocument()
  })

  it('opens a document full screen on a phone', async () => {
    setViewport('phone')
    signInAs()
    serveSession(detail())
    renderRoute(SESSION_PATH)

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.queryByRole('complementary', { name: 'Output' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Open note: Launch plan' }))

    const dialog = await screen.findByRole('dialog', { name: 'Plan the launch' })
    expect(await within(dialog).findByRole('article', { name: 'Note: Launch plan' })).toBeInTheDocument()
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('opens the outputs from the page header on a phone, without a card, showing the latest document', async () => {
    setViewport('phone')
    signInAs()
    serveSession(detail())
    renderRoute(SESSION_PATH)

    await userEvent.click(await screen.findByRole('button', { name: 'Open panel' }))

    const dialog = await screen.findByRole('dialog', { name: 'Plan the launch' })
    expect(within(dialog).getByRole('tab', { name: 'Note' })).toHaveAttribute('aria-selected', 'true')
    expect(await within(dialog).findByRole('article', { name: 'Note: Launch plan' })).toBeInTheDocument()
  })

  it('closes the panel beside the chat and opens it again from the page header', async () => {
    setViewport('desktop')
    signInAs()
    serveSession(detail())
    renderRoute(SESSION_PATH)

    const panel = await screen.findByRole('complementary', { name: 'Output' })
    expect(screen.queryByRole('button', { name: 'Open panel' })).not.toBeInTheDocument()

    await userEvent.click(within(panel).getByRole('button', { name: 'Close panel' }))
    expect(screen.queryByRole('complementary', { name: 'Output' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Open panel' }))
    expect(await screen.findByRole('complementary', { name: 'Output' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open panel' })).not.toBeInTheDocument()
  })

  it('says when a note could not load', async () => {
    setViewport('desktop')
    signInAs()
    serveSession(detail({ messages: [...detail().messages, noteReplyMessage('msg-3', noteDocument('missing', 'Gone'))] }))
    renderRoute(SESSION_PATH)

    const panel = await screen.findByRole('complementary', { name: 'Output' })
    expect(await within(panel).findByText("We couldn't load this note.")).toBeInTheDocument()
  })

  it('says where notes will show before any is saved', async () => {
    setViewport('desktop')
    signInAs()
    serveSession(detail({ messages: [userMessage('msg-1', 'Hi'), { id: 'reply', role: 'assistant', parts: [{ type: 'text', text: 'Hello.' }] }] }))
    renderRoute(SESSION_PATH)

    expect(await within(await screen.findByRole('complementary', { name: 'Output' })).findByText('Ask for a note and it shows here.')).toBeInTheDocument()
  })

  it('archives into the Archived tab with the composer closed, and unarchives back', async () => {
    signInAs()
    const recorded = serveSession(detail())
    renderRoute(SESSION_PATH)

    await userEvent.click(await screen.findByRole('button', { name: 'More' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Archive' }))

    expect(await screen.findByText(/This session is archived/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled()

    await userEvent.click(screen.getByRole('link', { name: 'Back' }))
    expect(await screen.findByText('No chats yet.', { exact: false })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('tab', { name: 'Archived' }))
    await userEvent.click(await screen.findByRole('link', { name: /Plan the launch/ }))

    await userEvent.click(await screen.findByRole('button', { name: 'More' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Unarchive' }))

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toBeEnabled())
    expect(recorded.patches).toEqual([{ archived: true }, { archived: false }])
  })

  it('closes the composer at the message limit', async () => {
    signInAs()
    serveSession(detail({ userMessageCount: 40 }))
    renderRoute(SESSION_PATH)

    expect(await screen.findByText(/has used its 40 messages/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Start a new session' })).toHaveAttribute('href', '/chat')
  })

  it('shows the working state for a turn running elsewhere, then the reply once it lands', async () => {
    signInAs()
    let polls = 0
    let turnsSent = 0

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
        polls += 1
        return HttpResponse.json(polls === 1 ? detail({ status: 'working', messages: [userMessage('msg-1', 'Hi')] }) : detail())
      }),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () => {
        turnsSent += 1
        return HttpResponse.json({ message: 'unexpected' }, { status: 500 })
      }),
    )

    renderRoute(SESSION_PATH)

    expect(await screen.findByText('Thinking')).toBeInTheDocument()
    expect(await screen.findByText(REPLY_TEXT, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText('Thinking')).not.toBeInTheDocument()
    expect(turnsSent).toBe(0)
  })

  it('offers a retry when a turn running elsewhere fails, without starting one itself', async () => {
    signInAs()
    let polls = 0
    let turnsSent = 0

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
        polls += 1
        return HttpResponse.json(detail({ status: polls === 1 ? 'working' : 'ready', messages: [userMessage('msg-1', 'Hi')] }))
      }),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () => {
        turnsSent += 1
        return HttpResponse.json({ message: 'unexpected' }, { status: 500 })
      }),
    )

    renderRoute(SESSION_PATH)

    expect(await screen.findByRole('button', { name: 'Retry' }, { timeout: 5000 })).toBeInTheDocument()
    expect(turnsSent).toBe(0)
  })

  it('puts a message the server never stored back in the composer when Retry finds nothing to answer', async () => {
    signInAs()
    serveSession(detail())
    const turns: unknown[] = []

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
        turns.push(await request.json())
        if (turns.length === 1) return HttpResponse.error()
        return HttpResponse.json({ statusCode: 400, code: 'nothing-to-answer', message: 'Nothing to answer' }, { status: 400 })
      }),
    )

    renderRoute(SESSION_PATH)

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), 'Make it shorter{Enter}')
    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make it shorter'))
    expect(turns).toEqual([{ message: { id: expect.any(String), text: 'Make it shorter' } }, {}])
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('puts a message refused because a turn is running back in the composer and says why', async () => {
    signInAs()
    serveSession(detail())

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () =>
        HttpResponse.json({ statusCode: 409, code: 'turn-running', message: 'Refused' }, { status: 409 }),
      ),
    )

    renderRoute(SESSION_PATH)

    const composer = await screen.findByRole('textbox', { name: 'Message' })
    await userEvent.type(composer, 'Make it shorter{Enter}')

    expect(await screen.findByText("Your message wasn't sent. Try sending it again.")).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make it shorter')
    expect(screen.queryByText('Make it shorter', { selector: 'p' })).not.toBeInTheDocument()
  })

  it('shows Retry instead of rerunning an unanswered message when the page is reopened', async () => {
    signInAs()
    const recorded = serveSession(freshSession())

    renderRoute(SESSION_PATH)

    expect(await screen.findByText("This message hasn't been answered.")).toBeInTheDocument()
    expect(recorded.turns).toEqual([])

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([{}])
  })

  it('answers a just-started session once, and not again on reload', async () => {
    signInAs()
    const recorded = serveSession(freshSession(), noteTurnChunks().slice(0, 3))
    const router = openStartedSession()

    await waitFor(() => expect(recorded.turns).toEqual([{}]))
    await waitFor(() => expect(router.state.location.state).toBeNull())

    // A reload opens the page again with the state it was left with.
    cleanup()
    const reads = recorded.sessionReads
    renderRoute(SESSION_PATH, router.state.location.state ?? undefined)

    await waitFor(() => expect(recorded.sessionReads).toBeGreaterThan(reads))
    expect(await screen.findByRole('textbox')).toBeInTheDocument()
    expect(recorded.turns).toEqual([{}])
  })

  it('shows a reply that came back empty as a failed turn with Retry, not as a blank reply', async () => {
    signInAs()
    let session = freshSession()
    const turns: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
        turns.push(await request.json())

        if (turns.length === 1) {
          return uiStream([
            { type: 'start', messageId: 'msg-empty' },
            { type: 'start-step' },
            { type: 'finish-step' },
            { type: 'finish' },
            { type: 'error', errorText: 'Something went wrong writing this reply. Try again.' },
          ])
        }

        session = detail()
        return uiStream(noteTurnChunks())
      }),
    )

    openStartedSession()

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored session once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([{}, {}])
  })

  it('puts a message the agent declined back in the composer and says so', async () => {
    signInAs()
    serveSession(detail())

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () =>
        uiStream([
          { type: 'start', messageId: 'msg-declined-reply' },
          { type: 'start-step' },
          { type: 'finish-step' },
          { type: 'finish' },
          { type: 'error', errorText: 'reply-declined' },
        ]),
      ),
    )

    renderRoute(SESSION_PATH)

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), 'Something it declines{Enter}')

    expect(await screen.findByText(`${AGENT_NAME} couldn't answer that message, so it's back in the box. Try rewording it.`)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Something it declines')
    expect(screen.queryByText('Something it declines', { selector: 'p' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('tells the user to start over when the first message of a session is declined', async () => {
    signInAs()
    serveSession(freshSession())

    server.use(
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), () =>
        uiStream([
          { type: 'start', messageId: 'msg-declined-reply' },
          { type: 'start-step' },
          { type: 'finish-step' },
          { type: 'finish' },
          { type: 'error', errorText: 'first-message-declined' },
        ]),
      ),
    )

    openStartedSession()

    expect(await screen.findByText(`${AGENT_NAME} couldn't answer this. Start a new session and word it differently.`)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('offers a retry after a failed turn, which reruns it without resending the message', async () => {
    signInAs()
    let session = freshSession()
    const turns: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(apiUrl(`/api/sessions/${SESSION_ID}/turns`), async ({ request }) => {
        turns.push(await request.json())
        if (turns.length === 1) return HttpResponse.json({ message: 'Internal server error' }, { status: 500 })
        session = detail()
        return uiStream(noteTurnChunks())
      }),
    )

    openStartedSession()

    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored session once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([{}, {}])
  })
})

describe('Stopping a turn (integration)', () => {
  const TURNS_URL = apiUrl(`/api/sessions/${SESSION_ID}/turns`)
  // The reply has started saving a note when it is stopped.
  const runningChunks = () => noteTurnChunks().slice(0, 3)

  it('stops a running turn, leaves the composer usable and retries the same message', async () => {
    signInAs()
    let session = freshSession()
    const turns: unknown[] = []
    const stops: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(TURNS_URL, async ({ request }) => {
        turns.push(await request.json())
        if (turns.length === 1) return openUiStream(runningChunks())
        session = detail()
        return uiStream(noteTurnChunks())
      }),
      http.post(`${TURNS_URL}/stop`, async ({ request }) => {
        stops.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )

    openStartedSession()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText('You stopped this reply.')).toBeInTheDocument()
    // Names the message the stopped turn answers.
    expect(stops).toEqual([{ messageId: 'msg-1' }])
    // A lone step shows as it is, marked where the reply was cut off.
    expect(screen.getByText("Didn't finish")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1 step' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello')
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored session once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([{}, {}])
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
  })

  it('drops the stopped reply when a new message is sent instead', async () => {
    signInAs()
    // The server stores each sent message, and a reply only when the turn isn't stopped.
    let session = freshSession()
    const turns: unknown[] = []

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(TURNS_URL, async ({ request }) => {
        const body = (await request.json()) as { message?: { id: string; text: string } }
        turns.push(body)
        const sent = body.message ? [userMessage(body.message.id, body.message.text)] : []
        session = { ...session, messages: [...session.messages, ...sent] }
        if (turns.length === 1) return openUiStream(runningChunks())
        session = detail({ messages: [...session.messages, noteReplyMessage('msg-streamed')] })
        return uiStream(noteTurnChunks())
      }),
      http.post(`${TURNS_URL}/stop`, () => new HttpResponse(null, { status: 204 })),
    )

    openStartedSession()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))
    await screen.findByText('You stopped this reply.')
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Keep it short{Enter}')

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.queryByText("Didn't finish")).not.toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
    expect(turns).toEqual([{}, { message: { id: expect.any(String), text: 'Keep it short' } }])
  })

  it('keeps a reply that was saved before the stop reached the server', async () => {
    signInAs()
    let session = freshSession()

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => HttpResponse.json(session)),
      http.post(TURNS_URL, () => openUiStream(runningChunks())),
      http.post(`${TURNS_URL}/stop`, () => {
        session = detail()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    openStartedSession()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
  })

  it('offers a retry when the stop ended the turn but its answer was lost', async () => {
    signInAs()
    serveSession(freshSession(), runningChunks())

    server.use(
      http.post(TURNS_URL, () => openUiStream(runningChunks())),
      http.post(`${TURNS_URL}/stop`, () => HttpResponse.error()),
    )

    openStartedSession()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText('You stopped this reply.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('waits for the reply when the server could not stop the turn', async () => {
    signInAs()
    let session = freshSession()
    let reads = 0

    server.use(
      http.get(apiUrl(`/api/sessions/${SESSION_ID}`), () => {
        reads += 1
        return HttpResponse.json(session)
      }),
      http.post(TURNS_URL, () => openUiStream(runningChunks())),
      http.post(`${TURNS_URL}/stop`, () => {
        // The turn runs on and lands a moment later.
        session = { ...session, status: 'working' }

        setTimeout(() => {
          session = detail()
        }, 500)

        return HttpResponse.json({ message: 'Internal server error' }, { status: 500 })
      }),
    )

    openStartedSession()

    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText(REPLY_TEXT, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
    expect(reads).toBeGreaterThan(1)
  })
})

describe('Sessions page (integration)', () => {
  it('shows more sessions a page at a time', async () => {
    signInAs()

    server.use(
      http.get(apiUrl('/api/sessions'), ({ request }) => {
        const cursor = new URL(request.url).searchParams.get('cursor')

        return HttpResponse.json(
          cursor
            ? { items: [summary({ id: 'older', title: 'Write the newsletter' })], nextCursor: null }
            : { items: [summary()], nextCursor: SESSION_ID },
        )
      }),
    )

    renderRoute('/sessions')

    const list = await screen.findByRole('tabpanel', { name: 'Active' })
    expect(await within(list).findByRole('link', { name: /Plan the launch/ })).toBeInTheDocument()
    await userEvent.click(within(list).getByRole('button', { name: 'Show more' }))

    expect(await within(list).findByRole('link', { name: /Write the newsletter/ })).toBeInTheDocument()
    expect(within(list).queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument()
  })
})
