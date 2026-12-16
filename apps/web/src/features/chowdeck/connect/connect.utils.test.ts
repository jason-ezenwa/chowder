import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/api/api-fetch'
import { callbackFailureFor } from './connect.utils'

function apiError(status: number, code?: string) {
  return new ApiError(status, 'failed', code ? { code } : null)
}

describe('callbackFailureFor', () => {
  it('reads an unknown, expired or used sign-in as expired', () => {
    expect(callbackFailureFor(apiError(400))).toBe('expired')
  })

  it('reads a code Chowdeck refused as refused', () => {
    expect(callbackFailureFor(apiError(422, 'chowdeck-request-failed'))).toBe('refused')
  })

  it('reads Chowdeck not answering as unavailable', () => {
    expect(callbackFailureFor(apiError(503, 'chowdeck-unavailable'))).toBe('unavailable')
  })

  it('reads anything else as a plain failure', () => {
    expect(callbackFailureFor(apiError(500))).toBe('failed')
    expect(callbackFailureFor(new TypeError('Failed to fetch'))).toBe('failed')
  })
})
