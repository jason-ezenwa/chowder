import { describe, expect, it } from 'vitest'
import { formatKobo } from './format-kobo'

describe('formatKobo', () => {
  it('shows whole naira with thousands separators', () => {
    expect(formatKobo(450000)).toBe('₦4,500')
    expect(formatKobo(123456700)).toBe('₦1,234,567')
  })

  it('keeps the kobo when a price has them', () => {
    expect(formatKobo(450050)).toBe('₦4,500.50')
  })

  it('shows nothing owed as ₦0', () => {
    expect(formatKobo(0)).toBe('₦0')
  })
})
