import type { ChatLocationState } from '@/features/sessions/chat/chat.types'

export const ORDERS_QUERY_KEYS = {
  all: ['orders'] as const,
  list: ['orders', 'list'] as const,
  detail: (id: string) => ['orders', 'detail', id] as const,
  quote: (id: string) => ['orders', 'quote', id] as const,
}

// The card's Change opens the composer ready to say what to change.
export const CHANGE_ORDER_STATE: ChatLocationState = { prefill: 'Change my order: ' }

export const ORDERS_FAILED_MESSAGE = "We couldn't load your orders. Try again."
export const ORDER_FAILED_MESSAGE = "We couldn't load this order. Try again."
export const QUOTE_FAILED_MESSAGE = "We couldn't load this quote."
export const PAYMENT_FAILED_MESSAGE = "Couldn't switch payment. Try again."
export const REFRESH_FAILED_MESSAGE = "Couldn't get a new quote. Try again."

// Chowder can't cancel or raise an issue: the Chowdeck app can.
export const CHOWDECK_HELP_LINE = 'To cancel or get help, use the Chowdeck app.'

export const NO_PAYMENT_LINE = 'To pay another way, add a card in the Chowdeck app.'

export const PAYMENT_SHEET_LINE = 'Payment stays in Chowdeck. Add cards in the Chowdeck app.'
export const PAYMENT_SUBLINES = { wallet: 'Your Chowdeck balance', card: 'Card saved in Chowdeck' } as const

export const WALLET_SHORT_LINE = "Your Chowdeck wallet doesn't cover this order. Top it up in the Chowdeck app or pay by card."
export const walletShortLine = (shortfall: string) =>
  `Your Chowdeck wallet is short by ${shortfall}. Top it up in the Chowdeck app or pay by card.`
export const CARD_REFUSED_PREFIX = 'Chowdeck refused this card'
