import type { MealPlan } from '@chowder/contracts'
import { TZDate } from '@date-fns/tz'
import { addWeeks, format, parseISO, startOfWeek } from 'date-fns'
import { formatKobo } from '@/lib/format-kobo'
import { LUNCH_COUNT_WORDS, PLAN_TIME_ZONE } from './meal-plan.constants'

// The line under the total: "Five lunches, estimated".
export function lunchesLine(count: number): string {
  return `${LUNCH_COUNT_WORDS[count] ?? count} ${count === 1 ? 'lunch' : 'lunches'}, estimated`
}

// "Week of 14 Dec". The date is read as a calendar day, so no time zone moves it.
export function weekOfLabel(weekOf: string): string {
  return `Week of ${format(parseISO(weekOf), 'd MMM')}`
}

// The plan's week next to this week in Lagos: "This week", "Next week" or "Week of 7 Dec".
export function planWeekLabel(weekOf: string, now = new Date()): string {
  const thisMonday = startOfWeek(new TZDate(now, PLAN_TIME_ZONE), { weekStartsOn: 1 })

  if (weekOf === format(thisMonday, 'yyyy-MM-dd')) return 'This week'
  if (weekOf === format(addWeeks(thisMonday, 1), 'yyyy-MM-dd')) return 'Next week'
  return weekOfLabel(weekOf)
}

// The profile hub's line for the plan.
export function mealPlanSummary(plan: MealPlan | null): string {
  return plan ? `${planWeekLabel(plan.weekOf)} · ${formatKobo(plan.total)}` : 'No plan yet'
}
