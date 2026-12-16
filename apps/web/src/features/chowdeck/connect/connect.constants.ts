import type { ChowdeckConnectionStatus } from '@chowder/contracts'
import { ReceiptIcon } from '@phosphor-icons/react/dist/csr/Receipt'
import { StorefrontIcon } from '@phosphor-icons/react/dist/csr/Storefront'
import { WalletIcon } from '@phosphor-icons/react/dist/csr/Wallet'
import type { CallbackFailure } from './connect.types'

// The Connected apps card's status line, its dot, and the button that fixes it.
export const APP_CARD_STATUS: Record<
  ChowdeckConnectionStatus,
  { label: string; dot: string; action: string | null }
> = {
  connected: { label: 'Connected', dot: 'bg-status-ready', action: null },
  'reconnect-required': { label: 'Signed out', dot: 'bg-warning', action: 'Reconnect' },
  'not-connected': { label: 'Not connected', dot: 'bg-border-strong', action: 'Connect' },
}

// What Chowdeck is used for, on the Connected apps card.
export const APP_CARD_ACCESS = [
  { title: 'Restaurants and menus', description: 'Used to find food near you', icon: StorefrontIcon },
  { title: 'Orders and tracking', description: 'Only after you confirm', icon: ReceiptIcon },
  { title: 'Payment', description: 'Chowdeck wallet, managed in Chowdeck', icon: WalletIcon },
] as const

export const CONNECT_CAN = [
  'See restaurants, menus and prices near you',
  'Place an order after you tap Confirm',
  'Track your delivery',
] as const

export const CONNECT_CANNOT = ['Order without your confirmation', 'See your card details. Payment stays in Chowdeck.'] as const

export const DISCONNECT_FAILED_MESSAGE = "We couldn't disconnect Chowdeck. Try again."

export const START_FAILED_MESSAGE = "We couldn't start connecting Chowdeck. Try again."

// The callback page's message for each way Chowdeck's sign-in can fail to finish.
export const CALLBACK_FAILURES: Record<CallbackFailure, { title: string; description: string }> = {
  cancelled: {
    title: "Chowdeck isn't connected",
    description: 'Sign-in on Chowdeck was cancelled. Try again whenever you’re ready.',
  },
  expired: { title: 'That sign-in has expired', description: 'Start connecting Chowdeck again.' },
  refused: { title: "Chowdeck couldn't finish signing you in", description: 'Try connecting again.' },
  unavailable: { title: "Chowdeck isn't responding", description: 'Try again in a moment.' },
  failed: { title: 'Something went wrong', description: "We couldn't finish connecting Chowdeck. Try again." },
}

export const HTTP_BAD_REQUEST = 400
