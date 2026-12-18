import { generatePath } from 'react-router'

// Mirrors the server's Better Auth password limits.
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export const TOO_MANY_REQUESTS_STATUS = 429
export const RATE_LIMITED_MESSAGE = 'Too many attempts. Try again in a few minutes.'

export const PATHS = {
  // The landing page. Signed-in visitors see it too, with a way into the chat.
  landing: '/',
  // The Chat tab: the user's one chat.
  home: '/chat',
  orders: '/orders',
  orderDetail: '/orders/:id',
  signIn: '/sign-in',
  signUp: '/sign-up',
  onboarding: '/onboarding',
  // Onboarding step 3: connect Chowdeck, or skip to the chat.
  onboardingConnect: '/onboarding/connect',
  profile: '/profile',
  preferences: '/profile/preferences',
  connectedApps: '/profile/connected-apps',
  mealPlan: '/profile/meal-plan',
  deliveryAddresses: '/profile/delivery-addresses',
  addAddress: '/profile/delivery-addresses/add',
  confirmAddress: '/profile/delivery-addresses/add/confirm',
  // The connect flow: the Connect screen, Chowdeck's redirect back, then the address picker.
  connectChowdeck: '/connect/chowdeck',
  chowdeckCallback: '/connect/chowdeck/callback',
  chowdeckAddress: '/connect/chowdeck/address',
  verifyEmail: '/verify-email',
  emailVerified: '/email-verified',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
} as const

export const SIGN_UP_ERRORS: Record<number, string> = {
  [TOO_MANY_REQUESTS_STATUS]: RATE_LIMITED_MESSAGE,
}

export const SIGN_IN_ERRORS: Record<number, string> = {
  401: 'Incorrect email or password.',
  [TOO_MANY_REQUESTS_STATUS]: RATE_LIMITED_MESSAGE,
}

// One order's details screen.
export const orderPath = (id: string) => generatePath(PATHS.orderDetail, { id })
