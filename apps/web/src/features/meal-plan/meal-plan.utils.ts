import type { MealPlan } from '@chowder/contracts'
import { format, parse } from 'date-fns'
import { formatKobo } from '@/lib/format-kobo'
import { LUNCH_COUNT_WORDS } from './meal-plan.constants'

// The line under the total: "Five lunches, estimated".
export function lunchesLine(count: number): string {
  return `${LUNCH_COUNT_WORDS[count] ?? count} ${count === 1 ? 'lunch' : 'lunches'}, estimated`
}

// "Week of 14 Dec". The date is read as a calendar day, so no time zone moves it.
export function weekOfLabel(weekOf: string): string {
  return `Week of ${format(parse(weekOf, 'yyyy-MM-dd', new Date()), 'd MMM')}`
}

// The profile hub's line for the plan.
export function mealPlanSummary(plan: MealPlan | null): string {
  return plan ? `This week · ${formatKobo(plan.total)}` : 'No plan yet'
}
