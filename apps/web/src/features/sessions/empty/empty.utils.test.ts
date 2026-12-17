import { describe, expect, it } from 'vitest'
import { greeting } from './empty.utils'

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
