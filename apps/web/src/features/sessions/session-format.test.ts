import { describe, expect, it } from 'vitest'
import { formatResetDate } from './session-format'

describe('formatResetDate', () => {
  it('reads the reset in UTC, so the first of the month never shows as the last day of the one before', () => {
    expect(formatResetDate('2026-12-01T00:00:00.000Z')).toBe('December 1')
  })
})
