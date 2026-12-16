import type { SessionMessage } from '@chowder/contracts'
import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import {
  CHOWDECK_PHOTO,
  connectReplyMessage,
  meal,
  planReplyMessage,
  recommendReplyMessage,
  serveChat,
  storedChat,
  userMessage,
} from './session-fixtures'

const ASKED = 'Lunch under ₦5k'

// Opens the chat on the user asking, then `reply`.
function openChatWith(reply: SessionMessage) {
  signInAs()
  serveChat(storedChat({ messages: [userMessage('msg-1', ASKED), reply] }))
  return renderRoute('/chat')
}

async function dishRow(title: string) {
  const list = await screen.findByRole('list', { name: 'Recommended dishes' })
  const row = within(list).getByText(title).closest('[role="listitem"]')
  if (!(row instanceof HTMLElement)) throw new Error(`No row for ${title}`)
  return row
}

describe('Chat: recommendation card (integration)', () => {
  it('lists each dish with its Chowdeck photo, restaurant and price, and no way to order', async () => {
    openChatWith(recommendReplyMessage([meal(), meal({ title: 'Beef suya salad', restaurant: 'Kilo Grill', price: 500000, itemId: 22 })]))

    const row = await dishRow('Grilled chicken jollof bowl')
    expect(within(row).getByText('Ember & Leaf')).toBeInTheDocument()
    expect(within(row).getByText('₦4,200')).toBeInTheDocument()
    expect(row.querySelector('img')).toHaveAttribute('src', CHOWDECK_PHOTO)
    expect(within(await dishRow('Beef suya salad')).getByText('₦5,000')).toBeInTheDocument()
    expect(screen.getByText('Picked dishes')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /order/i })).not.toBeInTheDocument()
  })

  it('shows the bowl in place of a photo that fails to load', async () => {
    openChatWith(recommendReplyMessage([meal()]))

    const row = await dishRow('Grilled chicken jollof bowl')
    const photo = row.querySelector('img')
    if (!photo) throw new Error('No photo')
    fireEvent.error(photo)

    expect(row.querySelector('img')).toBeNull()
    expect(row.querySelector('svg')).not.toBeNull()
  })

  it('shows the bowl for a dish without a photo', async () => {
    openChatWith(recommendReplyMessage([meal({ image: undefined })]))

    const row = await dishRow('Grilled chicken jollof bowl')
    expect(row.querySelector('img')).toBeNull()
    expect(within(row).getByText('₦4,200')).toBeInTheDocument()
  })

  it('never loads a photo from a host other than Chowdeck', async () => {
    openChatWith(recommendReplyMessage([meal({ image: 'https://images.example.com/jollof.jpg' })]))

    const row = await dishRow('Grilled chicken jollof bowl')
    expect(row.querySelector('img')).toBeNull()
  })
})

describe('Chat: Chowdeck connect card (integration)', () => {
  it('asks to connect Chowdeck, and its button opens the connect flow coming back to the chat', async () => {
    const user = userEvent.setup()
    const router = openChatWith(connectReplyMessage('connect'))

    const card = await screen.findByRole('region', { name: 'Connect Chowdeck to order' })
    expect(within(card).getByText("I find what's open near you, and your addresses, through your Chowdeck account.")).toBeInTheDocument()

    await user.click(within(card).getByRole('link', { name: 'Connect Chowdeck' }))

    expect(await screen.findByRole('button', { name: 'Continue to Chowdeck' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/connect/chowdeck')
    expect(router.state.location.search).toBe('?returnTo=%2Fchat')
  })

  it('asks to sign in again when Chowdeck signed the user out', async () => {
    openChatWith(connectReplyMessage('reconnect'))

    const card = await screen.findByRole('region', { name: 'Chowdeck signed you out' })
    expect(within(card).getByText('Sign in again so I can keep finding food for you.')).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'Reconnect Chowdeck' })).toHaveAttribute('href', '/connect/chowdeck?returnTo=%2Fchat')
  })
})

describe('Chat: saved meal plan (integration)', () => {
  it('follows "Saved your meal plan" with the way to the plan in Profile', async () => {
    openChatWith(planReplyMessage({ weekOf: '2026-12-14', total: 2500000 }))

    expect(await screen.findByText('Saved your meal plan')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /Meal plan/ })
    expect(link).toHaveAttribute('href', '/profile/meal-plan')
    expect(link).toHaveTextContent('Week of 14 Dec · ₦25,000')
  })
})
