import { describe, expect, it } from 'vitest'
import { greeting, localDay } from './empty.utils'

function at(hour: number) {
  return new Date(2026, 11, 16, hour, 30)
}

describe('greeting', () => {
  it('says good morning before noon', () => {
    expect(greeting(at(0), 'Tolu')).toBe('Good morning, Tolu.')
    expect(greeting(at(11), 'Tolu')).toBe('Good morning, Tolu.')
  })

  it('says good afternoon from noon until five', () => {
    expect(greeting(at(12), 'Tolu')).toBe('Good afternoon, Tolu.')
    expect(greeting(at(16), 'Tolu')).toBe('Good afternoon, Tolu.')
  })

  it('says good evening from five', () => {
    expect(greeting(at(17), 'Tolu')).toBe('Good evening, Tolu.')
    expect(greeting(at(23), 'Tolu')).toBe('Good evening, Tolu.')
  })

  it('leaves the name out while it is unknown', () => {
    expect(greeting(at(9))).toBe('Good morning.')
  })
})

describe('localDay', () => {
  it('names the local calendar day, padded', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(localDay(new Date(2026, 11, 19, 0, 1))).toBe('2026-12-19')
  })
})
