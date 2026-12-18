import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { serveChat, storedChat } from '@/features/sessions/tests/__integration__/session-fixtures'
import { http, HttpResponse } from 'msw'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { orderDetail, orderSummary, serveOrders } from './order-fixtures'

const PAST = orderSummary({ id: 'order-0', restaurant: { id: 12, name: 'Kilo Grill' }, summary: '1 × Suya wrap', items: 'Suya wrap', status: 'Delivered', finished: true, step: 3, live: false, eta: null })

describe('Orders tab (integration)', () => {
  it('leads with the order on its way, then lists past orders', async () => {
    signInAs()
    serveOrders([orderSummary(), PAST])
    renderRoute('/orders')

    expect(await screen.findByRole('heading', { name: 'Ember & Leaf' })).toBeInTheDocument()
    expect(screen.getByText('Preparing', { selector: 'p' })).toBeInTheDocument()
    const past = screen.getByRole('region', { name: 'Past orders' })
    expect(within(past).getByText('Kilo Grill')).toBeInTheDocument()
    expect(within(past).queryByText('Ember & Leaf')).not.toBeInTheDocument()
  })

  it('lists an unfinished order from hours ago with past orders, not on top', async () => {
    signInAs()
    serveOrders([orderSummary({ live: false }), PAST])
    renderRoute('/orders')

    const past = await screen.findByRole('region', { name: 'Past orders' })
    expect(within(past).getByText('Ember & Leaf')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Ember & Leaf' })).not.toBeInTheDocument()
  })

  it('loads older orders on asking', async () => {
    signInAs()
    const older = orderSummary({ id: 'order-9', restaurant: { id: 13, name: 'Lagos Grill' }, finished: true, live: false })
    server.use(
      http.get(apiUrl('/api/orders'), ({ request }) =>
        new URL(request.url).searchParams.get('cursor') === 'order-0'
          ? HttpResponse.json({ orders: [older], nextCursor: null })
          : HttpResponse.json({ orders: [PAST], nextCursor: 'order-0' }),
      ),
    )
    renderRoute('/orders')

    await userEvent.click(await screen.findByRole('button', { name: 'Show older orders' }))

    expect(await screen.findByText('Lagos Grill')).toBeInTheDocument()
    expect(screen.getByText('Kilo Grill')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Show older orders' })).not.toBeInTheDocument()
  })

  it('says so when there are no orders yet', async () => {
    signInAs()
    serveOrders([])
    renderRoute('/orders')

    expect(await screen.findByText('No orders yet')).toBeInTheDocument()
  })

  it('reorders a past order from the chat composer', async () => {
    signInAs()
    serveOrders([PAST])
    serveChat(storedChat())
    renderRoute('/orders')

    await userEvent.click(await screen.findByRole('link', { name: 'Reorder' }))

    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue('Reorder Suya wrap from Kilo Grill')
  })

  it('opens an order with what was in it, where it goes and how it was paid', async () => {
    signInAs()
    serveOrders([orderSummary()], [orderDetail()])
    renderRoute('/orders/order-1')

    expect(await screen.findByRole('heading', { name: 'Ember & Leaf' })).toBeInTheDocument()
    expect(screen.getByText('Going to Home')).toBeInTheDocument()
    expect(screen.getByText('Paid with Wallet')).toBeInTheDocument()
    expect(screen.getByText('₦1,800')).toBeInTheDocument()
    expect(screen.getByText('To cancel or get help, use the Chowdeck app.')).toBeInTheDocument()
  })

  it("shows an unfinished order's steps, up to the one it has reached", async () => {
    signInAs()
    serveOrders([orderSummary()], [orderDetail()])
    renderRoute('/orders/order-1')

    const steps = await screen.findByRole('list', { name: 'Progress' })
    expect(within(steps).getAllByRole('listitem').map((step) => step.textContent)).toEqual([
      'Order confirmed',
      'Ember & Leaf is cooking',
      'Rider on the way',
      'Delivered',
    ])
    expect(steps.querySelector('[aria-current="step"]')).toHaveTextContent('Ember & Leaf is cooking')
  })

  it('shows a delivered order as delivered', async () => {
    signInAs()
    serveOrders([], [orderDetail({ status: 'Delivered', finished: true, step: 3, live: false })])
    renderRoute('/orders/order-1')

    const steps = await screen.findByRole('list', { name: 'Progress' })
    expect(steps.querySelector('[aria-current="step"]')).toHaveTextContent('Delivered')
  })

  it('shows no steps for a cancelled order', async () => {
    signInAs()
    serveOrders([], [orderDetail({ status: 'Cancelled', finished: true, step: 1, live: false })])
    renderRoute('/orders/order-1')

    expect(await screen.findByText('Paid with Wallet')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Progress' })).not.toBeInTheDocument()
  })
})
