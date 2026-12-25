import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { SessionMessage } from '@chowder/contracts'
import type { UIMessageChunk } from 'ai'
import { http, HttpResponse } from 'msw'
import { chatResponse, droppedUiStream, serveChat, storedChat, uiStream, userMessage } from '@/features/sessions/tests/__integration__/session-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { APPROVAL_ID, awaitingConfirmationMessage, quote, serveQuote } from './order-fixtures'

const PLACED_TEXT = 'Ordered. Your zobo is on its way.'

// The asked reply once the order went through: the call answered, then the agent's words.
function placedMessage(asked: SessionMessage): SessionMessage {
  const [start, place] = asked.parts
  return {
    ...asked,
    parts: [
      start,
      { ...place, state: 'output-available', approval: { id: APPROVAL_ID, approved: true }, output: { ok: true, status: 'placed' } } as SessionMessage['parts'][number],
      { type: 'step-start' },
      { type: 'text', text: PLACED_TEXT, state: 'done' },
    ],
  }
}

const PLACED_CHUNKS: UIMessageChunk[] = [
  { type: 'start', messageId: 'msg-quote' },
  { type: 'start-step' },
  { type: 'tool-output-available', toolCallId: 'msg-quote-place', output: { ok: true, status: 'placed' } },
  { type: 'finish-step' },
  { type: 'start-step' },
  { type: 'text-start', id: 'text-1' },
  { type: 'text-delta', id: 'text-1', delta: PLACED_TEXT },
  { type: 'text-end', id: 'text-1' },
  { type: 'finish-step' },
  { type: 'finish' },
]

function openChatAwaitingConfirmation() {
  signInAs()
  const recorded = serveChat(storedChat({ messages: [userMessage('msg-1', 'Order the zobo.'), awaitingConfirmationMessage()] }))
  const router = renderRoute('/chat')
  return { recorded, router }
}

describe('Chat: order confirmation card (integration)', () => {
  it('shows the quote with its lines, fees, total and payment, and orders nothing by itself', async () => {
    serveQuote(quote())
    const { recorded } = openChatAwaitingConfirmation()

    const card = await screen.findByRole('region', { name: 'Order quote' })
    expect(within(card).getByText('Ember & Leaf')).toBeInTheDocument()
    expect(within(card).getByText('₦1,800')).toBeInTheDocument()
    expect(within(card).getByRole('group', { name: 'Payment' })).toHaveTextContent('Wallet')
    expect(recorded.turns).toEqual([])
  })

  it('answers the pending call with approval when the user confirms, and the agent carries on', async () => {
    serveQuote(quote())
    signInAs()
    const asked = awaitingConfirmationMessage()
    const turns: unknown[] = []
    let chat = storedChat({ messages: [userMessage('msg-1', 'Order the zobo.'), asked] })

    // The server answers the card and carries the same reply on.
    server.use(
      http.get(apiUrl('/api/chat'), () => HttpResponse.json(chatResponse(chat))),
      http.post(apiUrl('/api/chat/turns'), async ({ request }) => {
        turns.push(await request.json())
        chat = { ...chat, messages: [chat.messages[0], placedMessage(asked)] }
        return uiStream(PLACED_CHUNKS)
      }),
    )
    renderRoute('/chat')

    const card = await screen.findByRole('region', { name: 'Order quote' })
    await userEvent.click(within(card).getByRole('button', { name: 'Confirm order' }))

    // The reply re-renders once the chat reloads after the stream, so look it up again rather than hold the first node.
    await waitFor(() => expect(screen.getByText(PLACED_TEXT)).toBeInTheDocument())
    expect(turns).toEqual([{ approval: { id: APPROVAL_ID, approved: true } }])
    expect(screen.queryByRole('region', { name: 'Order quote' })).not.toBeInTheDocument()
  })

  it('shows the outcome when the connection drops after Confirm, without saying it failed', async () => {
    serveQuote(quote())
    signInAs()
    const asked = awaitingConfirmationMessage()
    let chat = storedChat({ messages: [userMessage('msg-1', 'Order the zobo.'), asked] })
    server.use(
      http.get(apiUrl('/api/chat'), () => HttpResponse.json(chatResponse(chat))),
      http.post(apiUrl('/api/chat/turns'), () => {
        chat = { ...chat, messages: [chat.messages[0], placedMessage(asked)] }
        return droppedUiStream(PLACED_CHUNKS.slice(0, 2))
      }),
    )
    renderRoute('/chat')

    const card = await screen.findByRole('region', { name: 'Order quote' })
    await userEvent.click(within(card).getByRole('button', { name: 'Confirm order' }))

    expect(await screen.findByText(PLACED_TEXT)).toBeInTheDocument()
    expect(screen.queryByText("Couldn't confirm your order. Try again.")).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Order quote' })).not.toBeInTheDocument()
  })

  it('puts the card back to tap again when the server did not take the Confirm', async () => {
    serveQuote(quote())
    signInAs()
    const chat = storedChat({ messages: [userMessage('msg-1', 'Order the zobo.'), awaitingConfirmationMessage()] })
    let attempts = 0
    server.use(
      http.get(apiUrl('/api/chat'), () => HttpResponse.json(chatResponse(chat))),
      http.post(apiUrl('/api/chat/turns'), () => {
        attempts += 1
        return HttpResponse.json({ statusCode: 409, code: 'turn-running', message: 'A reply is already being written' }, { status: 409 })
      }),
    )
    renderRoute('/chat')

    const card = await screen.findByRole('region', { name: 'Order quote' })
    await userEvent.click(within(card).getByRole('button', { name: 'Confirm order' }))

    expect(await screen.findByText("Couldn't confirm your order. Try again.")).toBeInTheDocument()
    const back = await screen.findByRole('region', { name: 'Order quote' })
    expect(within(back).getByRole('button', { name: 'Confirm order' })).toBeEnabled()
    expect(attempts).toBe(1)
  })

  it('switches payment by preparing the quote again', async () => {
    const card31 = { method: 'card' as const, id: 31, label: 'visa debit card ending with 4242' }
    const requests = serveQuote(quote(), quote({ payment: card31, total: 185000 }))
    openChatAwaitingConfirmation()

    const card = await screen.findByRole('region', { name: 'Order quote' })
    await userEvent.click(within(card).getByRole('button', { name: 'Change payment' }))
    const sheet = await screen.findByRole('dialog', { name: 'Pay with' })
    expect(within(sheet).getByRole('radio', { name: 'Wallet' })).toBeChecked()
    await userEvent.click(within(sheet).getByRole('radio', { name: card31.label }))

    expect(await within(card).findByText('₦1,850')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Pay with' })).not.toBeInTheDocument()
    expect(requests.payments).toEqual([{ method: 'card', paymentMethodId: 31 }])
  })

  it('says on the card how short the wallet is when Chowdeck refuses it', async () => {
    const card31 = { method: 'card' as const, id: 31, label: 'visa debit card ending with 4242' }
    serveQuote(quote({ payment: card31, total: 185000 }), undefined, { code: 'wallet-short', message: "Your Chowdeck wallet doesn't cover this order", shortfall: 180000 })
    openChatAwaitingConfirmation()

    const card = await screen.findByRole('region', { name: 'Order quote' })
    await userEvent.click(within(card).getByRole('button', { name: 'Change payment' }))
    await userEvent.click(await screen.findByRole('radio', { name: 'Wallet' }))

    expect(await within(card).findByText('Your Chowdeck wallet is short by ₦1,800. Top it up in the Chowdeck app or pay by card.')).toBeInTheDocument()
    expect(within(card).getByRole('group', { name: 'Payment' })).toHaveTextContent(card31.label)
  })

  it("says on the card why Chowdeck refused the card, in Chowdeck's words", async () => {
    const reason = 'This card is locked. Unlock it with your bank or use another card.'
    serveQuote(quote(), undefined, { code: 'card-refused', message: 'Chowdeck refused this card', reason })
    openChatAwaitingConfirmation()

    const card = await screen.findByRole('region', { name: 'Order quote' })
    await userEvent.click(within(card).getByRole('button', { name: 'Change payment' }))
    await userEvent.click(await screen.findByRole('radio', { name: 'visa debit card ending with 4242' }))

    expect(await within(card).findByText(`Chowdeck refused this card: ${reason}`)).toBeInTheDocument()
    expect(within(card).getByRole('group', { name: 'Payment' })).toHaveTextContent('Wallet')
  })

  it('offers only the payments Chowdeck can take', async () => {
    const options = quote().paymentOptions.map((option) => (option.method === 'wallet' ? { ...option, eligible: false } : option))
    const card31 = { method: 'card' as const, id: 31, label: 'visa debit card ending with 4242' }
    serveQuote(quote({ payment: card31, paymentOptions: options }))
    openChatAwaitingConfirmation()

    const card = await screen.findByRole('region', { name: 'Order quote' })
    expect(within(card).getByRole('group', { name: 'Payment' })).toHaveTextContent(card31.label)
    expect(within(card).queryByRole('button', { name: 'Change payment' })).not.toBeInTheDocument()
    expect(within(card).getByText('To pay another way, add a card in the Chowdeck app.')).toBeInTheDocument()
  })

  it('gets a new quote once the old one expired, instead of confirming it', async () => {
    const requests = serveQuote(quote({ expiresAt: new Date(Date.now() - 1000).toISOString() }), quote())
    openChatAwaitingConfirmation()

    const card = await screen.findByRole('region', { name: 'Order quote' })
    expect(within(card).getByText('This quote expired')).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Confirm order' })).not.toBeInTheDocument()

    await userEvent.click(within(card).getByRole('button', { name: 'Get a new quote' }))

    expect(await within(card).findByRole('button', { name: 'Confirm order' })).toBeEnabled()
    expect(requests.refreshes).toBe(1)
  })

  it('opens the composer ready to say what to change', async () => {
    serveQuote(quote())
    openChatAwaitingConfirmation()

    const card = await screen.findByRole('region', { name: 'Order quote' })
    await userEvent.click(within(card).getByRole('link', { name: 'Change' }))

    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue('Change my order: ')
  })
})
