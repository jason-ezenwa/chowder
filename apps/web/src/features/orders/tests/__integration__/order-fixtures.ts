import type { OrderDetailResponse, OrderSummary, QuoteResponse, SessionMessage } from '@chowder/contracts'
import { http, HttpResponse } from 'msw'
import { apiUrl } from '@/test/integration/handlers'
import { server } from '@/test/integration/server'

export const QUOTE_ID = 'a'.repeat(24)
export const APPROVAL_ID = 'approval-1'

const CARD = { method: 'card' as const, id: 31, label: 'visa debit card ending with 4242', eligible: true }
const WALLET = { method: 'wallet' as const, id: null, label: 'Wallet', eligible: true }

export function quote(overrides: Partial<QuoteResponse> = {}): QuoteResponse {
  return {
    id: QUOTE_ID,
    restaurant: { id: 11, name: 'Ember & Leaf' },
    lines: [{ name: 'Chilled zobo', quantity: 2, price: 80000 }],
    fees: [
      { label: 'Delivery fee', amount: 90000 },
      { label: 'Service fee', amount: 10000 },
    ],
    total: 180000,
    currency: 'NGN',
    payment: { method: 'wallet', id: null, label: 'Wallet' },
    paymentOptions: [WALLET, CARD],
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    status: 'open',
    ...overrides,
  }
}

const PLACE_METADATA = { icon: 'basket', active: 'Placing your order', done: 'Placed your order', failed: "Couldn't place your order" }

// A stored reply that quoted the cart and is waiting on the user to confirm.
export function awaitingConfirmationMessage(id = 'msg-quote'): SessionMessage {
  return {
    id,
    role: 'assistant',
    parts: [
      { type: 'step-start' },
      {
        type: 'tool-place_order',
        toolCallId: `${id}-place`,
        state: 'approval-requested',
        input: { quote_id: QUOTE_ID },
        approval: { id: APPROVAL_ID },
        toolMetadata: PLACE_METADATA,
      },
    ],
  }
}

type QuoteRequests = { payments: unknown[]; refreshes: number }

// The quote's endpoints. Switching payment or refreshing answers with `next`, or fails with `refusal`.
export function serveQuote(current: QuoteResponse, next: QuoteResponse = current, refusal?: Record<string, unknown>): QuoteRequests {
  const requests: QuoteRequests = { payments: [], refreshes: 0 }

  server.use(
    http.get(apiUrl(`/api/orders/quotes/${QUOTE_ID}`), () => HttpResponse.json(current)),
    http.post(apiUrl(`/api/orders/quotes/${QUOTE_ID}/payment`), async ({ request }) => {
      requests.payments.push(await request.json())
      return refusal ? HttpResponse.json({ statusCode: 400, ...refusal }, { status: 400 }) : HttpResponse.json(next)
    }),
    http.post(apiUrl(`/api/orders/quotes/${QUOTE_ID}/refresh`), () => {
      requests.refreshes += 1
      return HttpResponse.json(next)
    }),
  )

  return requests
}

export function orderSummary(overrides: Partial<OrderSummary> = {}): OrderSummary {
  return {
    id: 'order-1',
    restaurant: { id: 11, name: 'Ember & Leaf' },
    summary: '2 × Chilled zobo',
    items: 'Chilled zobo ×2',
    total: 180000,
    currency: 'NGN',
    status: 'Preparing',
    finished: false,
    step: 1,
    live: true,
    eta: '2026-12-18T13:24:00.000Z',
    placedAt: '2026-12-18T12:40:00.000Z',
    ...overrides,
  }
}

export function orderDetail(overrides: Partial<OrderDetailResponse> = {}): OrderDetailResponse {
  return {
    ...orderSummary(),
    lines: [{ name: 'Chilled zobo', quantity: 2, price: 80000 }],
    fees: [{ label: 'Delivery fee', amount: 90000 }],
    address: { label: 'Home' },
    payment: { label: 'Wallet' },
    chowdeckOrderId: 777001,
    ...overrides,
  }
}

export function serveOrders(orders: OrderSummary[], details: OrderDetailResponse[] = []): { detailReads: number } {
  const recorded = { detailReads: 0 }

  server.use(
    http.get(apiUrl('/api/orders'), () => HttpResponse.json({ orders, nextCursor: null })),
    http.get(apiUrl('/api/orders/:id'), ({ params }) => {
      recorded.detailReads += 1
      const found = details.find((detail) => detail.id === params.id)
      return found ? HttpResponse.json(found) : HttpResponse.json({ message: 'Not found' }, { status: 404 })
    }),
  )

  return recorded
}
