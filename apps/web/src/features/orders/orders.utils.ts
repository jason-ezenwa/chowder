import { DELIVERED_STEP, type OrderLine, type OrderSummary, type PaymentOption } from '@chowder/contracts'
import type { ChatLocationState } from '@/features/sessions/chat/chat.types'
import { ApiError } from '@/lib/api/api-fetch'
import { formatKobo } from '@/lib/format-kobo'
import { CARD_REFUSED_PREFIX, WALLET_SHORT_LINE, walletShortLine } from './orders.constants'

// "Jollof bowl ×1".
export function lineLabel({ name, quantity }: OrderLine): string {
  return `${name} ×${quantity}`
}

export function isExpired(expiresAt: string, now: number): boolean {
  return new Date(expiresAt).getTime() <= now
}

// Reorder opens the chat ready to ask for the same food again.
export function reorderState(order: Pick<OrderSummary, 'items' | 'restaurant'>): ChatLocationState {
  return { prefill: `Reorder ${order.items} from ${order.restaurant.name}` }
}

// The newest order still being tracked leads the tab; the rest are listed below it.
export function splitLive(orders: OrderSummary[]): { live: OrderSummary | null; past: OrderSummary[] } {
  const live = orders.find((order) => order.live) ?? null
  return { live, past: orders.filter((order) => order !== live) }
}

// "1:24 pm", in the reader's own time.
export function arrivalTime(eta: string): string {
  return new Date(eta).toLocaleTimeString('en-NG', { hour: 'numeric', minute: '2-digit' }).toLowerCase()
}

// "Yesterday", "Fri" or "9 Dec", relative to `now`.
export function placedLabel(placedAt: string, now: Date): string {
  const placed = new Date(placedAt)
  const days = Math.floor((startOfDay(now) - startOfDay(placed)) / 86_400_000)
  if (days === 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return placed.toLocaleDateString('en-GB', { weekday: 'short' })
  return placed.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

// One key per payment option: its method, and the card's id.
export const paymentKey = (option: Pick<PaymentOption, 'method' | 'id'>) => `${option.method}-${option.id ?? 'wallet'}`

// True when a finished order's status says it arrived, not that it was cancelled or failed.
export function isDelivered(order: Pick<OrderSummary, 'finished' | 'step'>): boolean {
  return order.finished && order.step === DELIVERED_STEP
}

// What the card says when Chowdeck refused the payment: how short the wallet is, or the card's reason.
export function paymentRefusalLine(error: unknown): string | null {
  if (!(error instanceof ApiError)) return null

  if (error.code === 'wallet-short') {
    const shortfall = typeof error.body?.shortfall === 'number' ? error.body.shortfall : null
    return shortfall === null ? WALLET_SHORT_LINE : walletShortLine(formatKobo(shortfall))
  }

  if (error.code === 'card-refused') {
    const reason = typeof error.body?.reason === 'string' ? error.body.reason : null
    return reason ? `${CARD_REFUSED_PREFIX}: ${reason}` : `${CARD_REFUSED_PREFIX}. Try another way to pay.`
  }

  return null
}
