import { PATHS } from '@/lib/auth/auth.constants'
import type { AddFlowState } from './addresses.types'

export const NO_SAVED_ADDRESSES_MESSAGE = 'There are no addresses on your Chowdeck account yet. Add one to carry on.'

export const SEARCH_DEBOUNCE_MS = 300
// Fewer letters than this match too much to be worth a call to Chowdeck.
export const SEARCH_MIN_LENGTH = 3

export const NO_MATCHES_MESSAGE = 'No matches. Try the street and the area.'
export const LOCATION_FAILED_MESSAGE = "We couldn't get your location. Search for the address instead."

export const DEFAULT_NOT_SET_MESSAGE = "Saved, but we couldn't make it your default. Pick it on Delivery addresses."

// Delivery addresses when there's no working connection to read them through.
export const CONNECT_FIRST = {
  'not-connected': {
    message: 'Your delivery addresses live on your Chowdeck account. Connect it to pick one.',
    action: 'Connect Chowdeck',
  },
  'reconnect-required': {
    message: 'Chowdeck signed you out. Sign in again to see your addresses.',
    action: 'Reconnect Chowdeck',
  },
} as const

export const ADD_FLOW: AddFlowState = {
  back: PATHS.deliveryAddresses,
  returnTo: PATHS.deliveryAddresses,
  setAsDefault: true,
}
