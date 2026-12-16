import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MealPlan } from '@chowder/contracts'
import { lunchesLine, mealPlanSummary, planWeekLabel, weekOfLabel } from './meal-plan.utils'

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

describe('planWeekLabel', () => {
  // Wednesday 16 Dec 2026 in Lagos.
  const now = new Date('2026-12-16T12:00:00Z')

  it("says this week for this week's Monday", () => {
    expect(planWeekLabel('2026-12-14', now)).toBe('This week')
  })

  it("says next week for next week's Monday", () => {
    expect(planWeekLabel('2026-12-21', now)).toBe('Next week')
  })

  it('names the Monday of any other week', () => {
    expect(planWeekLabel('2026-12-07', now)).toBe('Week of 7 Dec')
  })

  it('counts the week in Lagos, where Sunday night has already become Monday', () => {
    expect(planWeekLabel('2026-12-21', new Date('2026-12-20T23:30:00Z'))).toBe('This week')
  })
})

describe('mealPlanSummary', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T12:00:00Z') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const plan: MealPlan = { weekOf: '2026-12-14', days: [], total: 2500000, currency: 'NGN', updatedAt: '2026-12-14T09:00:00.000Z' }

  it('gives the week and its estimated total', () => {
    expect(mealPlanSummary(plan)).toBe('This week · ₦25,000')
  })

  it('says there is no plan yet', () => {
    expect(mealPlanSummary(null)).toBe('No plan yet')
  })
})
