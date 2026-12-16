import { describe, expect, it } from 'vitest'
import { dietChipsFor, dietsFromChips, tastesSummary } from './tastes.utils'

describe('tastesSummary', () => {
  it('names the diet, what to leave out and the usual spend', () => {
    expect(tastesSummary({ diets: ['halal'], leaveOut: ['pork', 'okra'], usualSpend: '5k' })).toBe(
      'Halal · no pork or okra · ₦5k',
    )
  })

  it('says no restrictions and leaves out an empty list and an open budget', () => {
    expect(tastesSummary({ diets: [], leaveOut: [], usualSpend: 'any' })).toBe('No restrictions')
  })

  it('lists three or more leave-outs with commas', () => {
    expect(
      tastesSummary({ diets: ['vegetarian', 'halal'], leaveOut: ['shellfish', 'peanuts', 'very-spicy'], usualSpend: '8k' }),
    ).toBe('Vegetarian, Halal · no shellfish, peanuts or very spicy · ₦8k')
  })
})

describe('diet chips', () => {
  it('presses No restrictions for an empty diet list', () => {
    expect(dietChipsFor([])).toEqual(['no-restrictions'])
    expect(dietChipsFor(['halal'])).toEqual(['halal'])
  })

  it('clears the diets when No restrictions is picked', () => {
    expect(dietsFromChips(['halal'], ['halal', 'no-restrictions'])).toEqual([])
  })

  it('drops No restrictions once a diet is picked', () => {
    expect(dietsFromChips([], ['no-restrictions', 'vegetarian'])).toEqual(['vegetarian'])
  })

  it('keeps the list empty when No restrictions is tapped again', () => {
    expect(dietsFromChips([], [])).toEqual([])
  })
})
