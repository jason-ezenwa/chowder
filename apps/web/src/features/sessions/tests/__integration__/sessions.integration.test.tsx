import { APP_CONFIG, type RunTurnRequest } from '@chowder/contracts'
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { setViewport } from '@/test/integration/viewport'
import {
  chatResponse,
  droppedUiStream,
  FIRST_MESSAGE,
  history,
  openUiStream,
  REPLY_TEXT,
  SEARCH_METADATA,
  searchReplyMessage,
  searchTurnChunks,
  serveChat,
  storedChat,
  uiStream,
  userMessage,
  type StoredChat,
} from './session-fixtures'

const TURNS_URL = apiUrl('/api/chat/turns')
const AGENT_NAME = APP_CONFIG.agent.name
const RESETS_AT = '2026-12-01T00:00:00.000Z'

// The chat before its first message.
const newChat = () => storedChat({ id: null, messages: [] })

// Serves `chat` as it changes, for tests whose turns change it themselves.
function serveChatState(read: () => StoredChat) {
  server.use(http.get(apiUrl('/api/chat'), () => HttpResponse.json(chatResponse(read()))))
}

// Sends `text` from the composer.
async function send(text: string) {
  await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), `${text}{Enter}`)
}

describe('Chat: the empty chat (integration)', () => {
  it('sends the first message from the empty chat and streams its reply', async () => {
    setViewport('desktop')
    signInAs()
    const recorded = serveChat(newChat())
    const router = renderRoute('/chat')

    await userEvent.type(await screen.findByRole('textbox', { name: 'Message' }), FIRST_MESSAGE)
    await userEvent.click(screen.getByRole('button', { name: 'Send' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/chat')
    expect(recorded.turns).toEqual([{ message: { id: expect.any(String), text: FIRST_MESSAGE } }])
    expect(screen.getByText('Searched restaurants')).toBeInTheDocument()
  })

  it('greets the person by first name and asks what they are in the mood for', async () => {
    signInAs()

    renderRoute('/chat')

    expect(await screen.findByRole('heading', { name: 'What are you in the mood for?' })).toBeInTheDocument()
    expect(await screen.findByText(/^Good (morning|afternoon|evening), Ada\.$/)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Past chats' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Earlier' })).not.toBeInTheDocument()
  })

  it('sends a suggestion as the first message', async () => {
    signInAs()
    const recorded = serveChat(newChat())
    renderRoute('/chat')

    const suggestions = await screen.findByRole('list', { name: 'Suggestions' })
    await userEvent.click(within(suggestions).getByRole('button', { name: 'Lunch under ₦5k' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([{ message: { id: expect.any(String), text: 'Lunch under ₦5k' } }])
  })

  it('keeps Send off until there is a message', async () => {
    signInAs()

    renderRoute('/chat')

    const field = await screen.findByRole('textbox', { name: 'Message' })
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()

    await userEvent.type(field, '   ')
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })
})

describe('Chat: the monthly message limit (integration)', () => {
  it('shows a turn refused at the limit with the reset date, keeping the message', async () => {
    signInAs()
    let chat = storedChat()
    serveChatState(() => chat)

    server.use(
      http.post(TURNS_URL, () => {
        chat = { ...chat, usage: { used: 300, limit: 300, resetsAt: RESETS_AT } }

        return HttpResponse.json(
          { statusCode: 429, code: 'monthly-message-limit', message: 'Monthly limit reached', used: 300, limit: 300, resetsAt: RESETS_AT },
          { status: 429 },
        )
      }),
    )

    renderRoute('/chat')
    await send('One more')

    expect(await screen.findByText("You've used all 300 messages this month. More on December 1.")).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('One more')
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled()
    expect(screen.queryByText('One more', { selector: 'p' })).not.toBeInTheDocument()
  })

  it('closes the composer once the month is used up', async () => {
    signInAs()
    serveChat(storedChat({ usage: { used: 300, limit: 300, resetsAt: RESETS_AT } }))
    renderRoute('/chat')

    expect(await screen.findByText("You've used all 300 messages this month. More on December 1.")).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toBeDisabled()
  })
})

describe('Chat: earlier messages (integration)', () => {
  // jsdom lays nothing out, so this stands in: every message is 100px tall and the reader's place is
  // the viewport's scrollTop.
  function fakeLayout() {
    const viewport = document.querySelector<HTMLElement>('[data-slot="session-thread-viewport"]')
    if (!viewport) throw new Error('The thread has not rendered')
    let top = 0

    Object.defineProperty(viewport, 'scrollHeight', {
      configurable: true,
      get: () => viewport.querySelectorAll('[data-slot="user-message"], [data-slot="agent-turn"]').length * 100,
    })

    Object.defineProperty(viewport, 'scrollTop', { configurable: true, get: () => top })

    viewport.scrollTo = ((options: ScrollToOptions) => {
      top = options.top ?? top
    }) as typeof viewport.scrollTo

    return {
      scrollTo(value: number) {
        top = value
        fireEvent.scroll(viewport)
      },
      get top() {
        return top
      },
    }
  }

  it('shows the latest page, then loads the one before above it, keeping the reader in place', async () => {
    signInAs()
    const recorded = serveChat(storedChat({ messages: history(40) }))
    renderRoute('/chat')

    expect(await screen.findByText('Question 11')).toBeInTheDocument()
    expect(screen.queryByText('Answer 10')).not.toBeInTheDocument()

    const layout = fakeLayout()
    layout.scrollTo(250)
    await userEvent.click(screen.getByRole('button', { name: 'Earlier' }))

    expect(await screen.findByText('Answer 10')).toBeInTheDocument()
    expect(recorded.earlierReads).toEqual(['msg-11'])
    // Ten messages, 1000px, came in above, so the reader still sees what they were reading.
    expect(layout.top).toBe(1250)
    expect(screen.getByText('Answer 10').compareDocumentPosition(screen.getByText('Question 11'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    // That was the first page.
    expect(screen.getByText('Question 1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Earlier' })).not.toBeInTheDocument()
  })

  it('keeps earlier messages shown when a reply lands and the latest page moves on', async () => {
    signInAs()
    const recorded = serveChat(storedChat({ messages: history(40) }))
    renderRoute('/chat')

    await userEvent.click(await screen.findByRole('button', { name: 'Earlier' }))
    expect(await screen.findByText('Question 1')).toBeInTheDocument()

    const reads = recorded.chatReads
    await send('And dessert?')

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    await waitFor(() => expect(recorded.chatReads).toBeGreaterThan(reads))
    expect(screen.getByText('Question 1')).toBeInTheDocument()
    expect(screen.getByText('Question 11')).toBeInTheDocument()
    expect(screen.getByText('And dessert?')).toBeInTheDocument()
  })
})

describe('Chat: composer prefill (integration)', () => {
  const PREFILL = 'Change my meal plan: '

  it('opens with the prefill ready to finish and send, and not again on reload', async () => {
    signInAs()
    const recorded = serveChat(storedChat())
    const router = renderRoute('/chat', { prefill: PREFILL })

    const field = await screen.findByRole<HTMLTextAreaElement>('textbox', { name: 'Message' })
    expect(field).toHaveValue(PREFILL)
    await waitFor(() => expect(field).toHaveFocus())
    expect(field.selectionStart).toBe(PREFILL.length)
    await waitFor(() => expect(router.state.location.state).toBeNull())

    await userEvent.keyboard('swap Tuesday{Enter}')
    await waitFor(() => expect(recorded.turns).toEqual([{ message: { id: expect.any(String), text: 'Change my meal plan: swap Tuesday' } }]))
    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue('')

    // A reload opens the page again with the state it was left with.
    cleanup()
    renderRoute('/chat', router.state.location.state ?? undefined)
    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue('')
  })
})

describe('Chat: the conversation (integration)', () => {
  it('sends only the new message and shows the reply', async () => {
    setViewport('desktop')
    signInAs()
    const recorded = serveChat(storedChat(), searchTurnChunks('msg-streamed', 'Two cheaper spots.'))
    renderRoute('/chat')

    const composer = await screen.findByRole('textbox', { name: 'Message' })
    await userEvent.type(composer, 'Make it cheaper{Enter}')

    expect(await screen.findByText('Two cheaper spots.')).toBeInTheDocument()
    expect(recorded.turns).toEqual([{ message: { id: expect.any(String), text: 'Make it cheaper' } }])
    expect(screen.getByText('Make it cheaper')).toBeInTheDocument()
  })

  it('draws the reply Markdown instead of showing its symbols', async () => {
    signInAs()
    const reply = { id: 'reply-md', role: 'assistant' as const, parts: [{ type: 'text', text: '- **Monday:** draft the post' }] }
    serveChat(storedChat({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    renderRoute('/chat')

    const item = await screen.findByRole('listitem')
    expect(item).toHaveTextContent('Monday: draft the post')
    expect(within(item).getByText('Monday:').tagName).toBe('STRONG')
  })

  it('does not start a turn when the last message is already answered', async () => {
    signInAs()
    const recorded = serveChat(storedChat())
    renderRoute('/chat')

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([])
  })

  it('draws tool steps from their metadata, failures with their failed text, and falls back to the gear without metadata', async () => {
    signInAs()

    const reply = {
      id: 'msg-reply',
      role: 'assistant' as const,
      parts: [
        { type: 'tool-search_restaurants', toolCallId: 'a', state: 'output-available', input: {}, output: { note: 'Lekki' }, toolMetadata: SEARCH_METADATA },
        { type: 'tool-mystery', toolCallId: 'b', state: 'output-available', input: {}, output: {} },
        { type: 'tool-search_restaurants', toolCallId: 'd', state: 'output-available', input: {}, output: { ok: false, note: 'Something went wrong on our side' }, toolMetadata: SEARCH_METADATA },
        { type: 'tool-odd_icon', toolCallId: 'c', state: 'output-available', input: {}, output: {}, toolMetadata: { icon: 'not-an-icon', active: 'Doing', done: 'Did' } },
        { type: 'text', text: 'Done.' },
      ],
    }

    serveChat(storedChat({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    renderRoute('/chat')

    await userEvent.click(await screen.findByRole('button', { name: '4 steps' }))

    expect(screen.getByText('Searched restaurants')).toBeInTheDocument()
    expect(screen.getByText('Lekki')).toBeInTheDocument()
    expect(screen.getByText("Couldn't search restaurants")).toBeInTheDocument()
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
        { type: 'tool-search_restaurants', toolCallId: 'a', state: 'output-available', input: {}, output: { note: 'Lekki' }, toolMetadata: SEARCH_METADATA },
        { type: 'text', text: 'Done.' },
      ],
    }

    serveChat(storedChat({ messages: [userMessage('msg-1', 'Hi'), reply] }))
    renderRoute('/chat')

    expect(await screen.findByText('Searched restaurants')).toBeInTheDocument()
    expect(screen.getByText('Lekki')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1 step' })).not.toBeInTheDocument()
  })

  it('titles the chat with the app name', async () => {
    signInAs()
    serveChat(storedChat())
    renderRoute('/chat')

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.getByText(APP_CONFIG.name, { selector: 'header' })).toBeInTheDocument()
  })

  it('shows the working state for a turn running elsewhere, then the reply once it lands', async () => {
    signInAs()
    let polls = 0
    let turnsSent = 0

    server.use(
      http.get(apiUrl('/api/chat'), () => {
        polls += 1
        return HttpResponse.json(chatResponse(polls === 1 ? storedChat({ status: 'working', messages: [userMessage('msg-1', 'Hi')] }) : storedChat()))
      }),
      http.post(TURNS_URL, () => {
        turnsSent += 1
        return HttpResponse.json({ message: 'unexpected' }, { status: 500 })
      }),
    )

    renderRoute('/chat')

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
      http.get(apiUrl('/api/chat'), () => {
        polls += 1
        return HttpResponse.json(chatResponse(storedChat({ status: polls === 1 ? 'working' : 'ready', messages: [userMessage('msg-1', 'Hi')] })))
      }),
      http.post(TURNS_URL, () => {
        turnsSent += 1
        return HttpResponse.json({ message: 'unexpected' }, { status: 500 })
      }),
    )

    renderRoute('/chat')

    expect(await screen.findByRole('button', { name: 'Retry' }, { timeout: 5000 })).toBeInTheDocument()
    expect(turnsSent).toBe(0)
  })

  it('puts a message the server never stored back in the composer when the connection drops', async () => {
    signInAs()
    serveChat(storedChat())
    const turns: unknown[] = []

    server.use(
      http.post(TURNS_URL, async ({ request }) => {
        turns.push(await request.json())
        return HttpResponse.error()
      }),
    )

    renderRoute('/chat')

    await send('Make it shorter')

    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make it shorter'))
    expect(turns).toEqual([{ message: { id: expect.any(String), text: 'Make it shorter' } }])
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('puts a message refused because a turn is running back in the composer and says why', async () => {
    signInAs()
    serveChat(storedChat())

    server.use(
      http.post(TURNS_URL, () =>
        HttpResponse.json({ statusCode: 409, code: 'turn-running', message: 'Refused' }, { status: 409 }),
      ),
    )

    renderRoute('/chat')
    await send('Make it shorter')

    expect(await screen.findByText("Your message wasn't sent. Try sending it again.")).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Make it shorter')
    expect(screen.queryByText('Make it shorter', { selector: 'p' })).not.toBeInTheDocument()
  })

  it('shows Retry instead of rerunning an unanswered message when the page is opened', async () => {
    signInAs()
    const recorded = serveChat(storedChat({ messages: [userMessage('msg-1', FIRST_MESSAGE)] }))

    renderRoute('/chat')

    expect(await screen.findByText("This message hasn't been answered.")).toBeInTheDocument()
    expect(recorded.turns).toEqual([])

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(recorded.turns).toEqual([{}])
  })

  it('shows a reply that came back empty as a failed turn with Retry, not as a blank reply', async () => {
    signInAs()
    let chat = newChat()
    const turns: RunTurnRequest[] = []
    serveChatState(() => chat)

    server.use(
      http.post(TURNS_URL, async ({ request }) => {
        turns.push((await request.json()) as RunTurnRequest)
        const [{ message }] = turns

        if (turns.length === 1) {
          chat = storedChat({ messages: [userMessage(message?.id ?? '', FIRST_MESSAGE)] })

          return uiStream([
            { type: 'start', messageId: 'msg-empty' },
            { type: 'start-step' },
            { type: 'finish-step' },
            { type: 'finish' },
            { type: 'error', errorText: 'Something went wrong writing this reply. Try again.' },
          ])
        }

        chat = storedChat({ messages: [...chat.messages, searchReplyMessage('msg-streamed')] })
        return uiStream(searchTurnChunks())
      }),
    )

    renderRoute('/chat')
    await send(FIRST_MESSAGE)

    expect(await screen.findByText('Something went wrong. Try again.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored chat once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([{ message: { id: expect.any(String), text: FIRST_MESSAGE } }, {}])
  })

  it('puts a message the agent declined back in the composer and says so', async () => {
    signInAs()
    serveChat(storedChat())

    server.use(
      http.post(TURNS_URL, () =>
        uiStream([
          { type: 'start', messageId: 'msg-declined-reply' },
          { type: 'start-step' },
          { type: 'finish-step' },
          { type: 'finish' },
          { type: 'error', errorText: 'reply-declined' },
        ]),
      ),
    )

    renderRoute('/chat')
    await send('Something it declines')

    expect(await screen.findByText(`${AGENT_NAME} couldn't answer that message, so it's back in the box. Try rewording it.`)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Something it declines')
    expect(screen.queryByText('Something it declines', { selector: 'p' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()
  })

  it('takes a declined first message back to the empty chat, ready to send again', async () => {
    signInAs()
    serveChat(newChat())

    server.use(
      http.post(TURNS_URL, () =>
        uiStream([
          { type: 'start', messageId: 'msg-declined-reply' },
          { type: 'start-step' },
          { type: 'finish-step' },
          { type: 'finish' },
          { type: 'error', errorText: 'reply-declined' },
        ]),
      ),
    )

    renderRoute('/chat')
    await send('Something it declines')

    expect(await screen.findByRole('heading', { name: 'What are you in the mood for?' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Something it declines'))
  })

  it('offers a retry after a failed turn, which reruns it without resending the message', async () => {
    signInAs()
    let chat = newChat()
    const turns: RunTurnRequest[] = []
    serveChatState(() => chat)

    server.use(
      http.post(TURNS_URL, async ({ request }) => {
        turns.push((await request.json()) as RunTurnRequest)
        const [{ message }] = turns
        const sent = userMessage(message?.id ?? '', FIRST_MESSAGE)

        if (turns.length === 1) {
          chat = storedChat({ messages: [sent] })
          return HttpResponse.json({ message: 'Internal server error' }, { status: 500 })
        }

        chat = storedChat({ messages: [sent, searchReplyMessage('msg-streamed')] })
        return uiStream(searchTurnChunks())
      }),
    )

    renderRoute('/chat')
    await send(FIRST_MESSAGE)
    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored chat once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([{ message: { id: expect.any(String), text: FIRST_MESSAGE } }, {}])
  })
})

describe('Losing the connection mid-reply (integration)', () => {
  // A new chat whose turn stores the message, then drops its stream. `status`: the server's from then on.
  function serveDropped(status: StoredChat['status']) {
    const state = { chat: newChat() }
    serveChatState(() => state.chat)

    server.use(
      http.post(TURNS_URL, async ({ request }) => {
        const { message } = (await request.json()) as RunTurnRequest
        state.chat = storedChat({ status, messages: [userMessage(message?.id ?? '', FIRST_MESSAGE)] })
        return droppedUiStream(searchTurnChunks().slice(0, 3))
      }),
    )

    return state
  }

  it('waits for a reply the server is still writing, then shows it, with no error', async () => {
    signInAs()
    const state = serveDropped('working')

    renderRoute('/chat')
    await send(FIRST_MESSAGE)

    expect(await screen.findByText('Thinking')).toBeInTheDocument()
    await waitFor(() => expect(state.chat.messages).toHaveLength(1))
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument()

    state.chat = storedChat({ messages: [...state.chat.messages, searchReplyMessage('msg-streamed')] })

    expect(await screen.findByText(REPLY_TEXT, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText('Something went wrong. Try again.')).not.toBeInTheDocument()
  })

  it('offers a retry when the server lost the reply too', async () => {
    signInAs()
    serveDropped('ready')

    renderRoute('/chat')
    await send(FIRST_MESSAGE)

    expect(await screen.findByText("This message hasn't been answered.")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})

describe('Stopping a turn (integration)', () => {
  // The reply has started a search when it is stopped.
  const runningChunks = () => searchTurnChunks().slice(0, 3)

  // A new chat whose turns store the sent message. The first stays open on `runningChunks`; later ones
  // finish with a saved reply.
  function serveStoppable() {
    const state = { chat: newChat(), turns: [] as RunTurnRequest[] }
    serveChatState(() => state.chat)

    server.use(
      http.post(TURNS_URL, async ({ request }) => {
        const body = (await request.json()) as RunTurnRequest
        state.turns.push(body)
        const sent = body.message ? [userMessage(body.message.id, body.message.text)] : []
        state.chat = storedChat({ messages: [...state.chat.messages, ...sent] })
        if (state.turns.length === 1) return openUiStream(runningChunks())
        state.chat = { ...state.chat, messages: [...state.chat.messages, searchReplyMessage('msg-streamed')] }
        return uiStream(searchTurnChunks())
      }),
    )

    return state
  }

  it('stops a running turn, leaves the composer usable and retries the same message', async () => {
    signInAs()
    const state = serveStoppable()
    const stops: unknown[] = []

    server.use(
      http.post(`${TURNS_URL}/stop`, async ({ request }) => {
        stops.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderRoute('/chat')
    await send(FIRST_MESSAGE)
    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText('You stopped this reply.')).toBeInTheDocument()
    // Names the message the stopped turn answers.
    expect(stops).toEqual([{ messageId: state.turns[0]?.message?.id }])
    // A lone step shows as it is, marked where the reply was cut off.
    expect(screen.getByText("Didn't finish")).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '1 step' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Stop' })).not.toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Message' }), 'Hello')
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled()

    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    // In one check: the streamed reply is redrawn from the stored chat once it lands.
    await waitFor(() => expect(screen.getByText(REPLY_TEXT)).toBeInTheDocument())
    expect(state.turns).toEqual([{ message: { id: expect.any(String), text: FIRST_MESSAGE } }, {}])
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
  })

  it('drops the stopped reply when a new message is sent instead', async () => {
    signInAs()
    const state = serveStoppable()
    server.use(http.post(`${TURNS_URL}/stop`, () => new HttpResponse(null, { status: 204 })))

    renderRoute('/chat')
    await send(FIRST_MESSAGE)
    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))
    await screen.findByText('You stopped this reply.')
    await send('Keep it short')

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.queryByText("Didn't finish")).not.toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()

    expect(state.turns).toEqual([
      { message: { id: expect.any(String), text: FIRST_MESSAGE } },
      { message: { id: expect.any(String), text: 'Keep it short' } },
    ])
  })

  it('keeps a reply that was saved before the stop reached the server', async () => {
    signInAs()
    const state = serveStoppable()

    server.use(
      http.post(`${TURNS_URL}/stop`, () => {
        state.chat = { ...state.chat, messages: [...state.chat.messages, searchReplyMessage('msg-streamed')] }
        return new HttpResponse(null, { status: 204 })
      }),
    )

    renderRoute('/chat')
    await send(FIRST_MESSAGE)
    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText(REPLY_TEXT)).toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
  })

  it('offers a retry when the stop ended the turn but its answer was lost', async () => {
    signInAs()
    serveStoppable()
    server.use(http.post(`${TURNS_URL}/stop`, () => HttpResponse.error()))

    renderRoute('/chat')
    await send(FIRST_MESSAGE)
    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText('You stopped this reply.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('waits for the reply when the server could not stop the turn', async () => {
    signInAs()
    const state = serveStoppable()
    let reads = 0

    server.use(
      http.get(apiUrl('/api/chat'), () => {
        reads += 1
        return HttpResponse.json(chatResponse(state.chat))
      }),
      http.post(`${TURNS_URL}/stop`, () => {
        // The turn runs on and lands a moment later.
        state.chat = { ...state.chat, status: 'working' }

        setTimeout(() => {
          state.chat = { ...state.chat, status: 'ready', messages: [...state.chat.messages, searchReplyMessage('msg-streamed')] }
        }, 500)

        return HttpResponse.json({ message: 'Internal server error' }, { status: 500 })
      }),
    )

    renderRoute('/chat')
    await send(FIRST_MESSAGE)
    await userEvent.click(await screen.findByRole('button', { name: 'Stop' }))

    expect(await screen.findByText(REPLY_TEXT, {}, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByText('You stopped this reply.')).not.toBeInTheDocument()
    expect(reads).toBeGreaterThan(1)
  })
})
