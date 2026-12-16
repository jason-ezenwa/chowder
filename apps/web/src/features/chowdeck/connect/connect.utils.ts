import { ApiError } from '@/lib/api/api-fetch'
import { chowdeckErrorCode } from '../chowdeck.utils'
import type { CallbackFailure } from './connect.types'

const HTTP_BAD_REQUEST = 400

export function callbackFailureFor(error: unknown): Exclude<CallbackFailure, 'cancelled'> {
  if (error instanceof ApiError && error.status === HTTP_BAD_REQUEST) return 'expired'

  switch (chowdeckErrorCode(error)) {
    case 'chowdeck-request-failed':
      return 'refused'
    case 'chowdeck-unavailable':
      return 'unavailable'
    default:
      return 'failed'
  }
}
