import { describe, expect, it } from 'vitest'
import type { MealPlan } from '@chowder/contracts'
import { lunchesLine, mealPlanSummary, weekOfLabel } from './meal-plan.utils'

describe('lunchesLine', () => {
  it('counts the lunches in words', () => {
    expect(lunchesLine(5)).toBe('Five lunches, estimated')
  })

  it('says lunch for a single day', () => {
    expect(lunchesLine(1)).toBe('One lunch, estimated')
  })
})

describe('weekOfLabel', () => {
  it('names the Monday the week starts on, whatever the time zone', () => {
    expect(weekOfLabel('2026-12-14')).toBe('Week of 14 Dec')
  })
})

describe('mealPlanSummary', () => {
  const plan: MealPlan = { weekOf: '2026-12-14', days: [], total: 2500000, currency: 'NGN', updatedAt: '2026-12-14T09:00:00.000Z' }

  it('gives the week and its estimated total', () => {
    expect(mealPlanSummary(plan)).toBe('This week · ₦25,000')
  })

  it('says there is no plan yet', () => {
    expect(mealPlanSummary(null)).toBe('No plan yet')
  })
})
