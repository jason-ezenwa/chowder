import type { MealPlanDay } from '@chowder/contracts'
import type { ChatLocationState } from '@/features/sessions/chat/chat.types'

export const MEAL_PLAN_QUERY_KEYS = {
  current: ['meal-plans', 'current'] as const,
}

export const DAY_LABELS: Record<MealPlanDay, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
}

// A plan holds one lunch a day, so at most seven.
// Plan weeks are counted in Lagos time, as the agent counts them.
export const PLAN_TIME_ZONE = 'Africa/Lagos'

export const LUNCH_COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'] as const

// The pencil opens the chat with this in the composer; changes go through the agent.
export const CHANGE_PLAN_STATE: ChatLocationState = { prefill: 'Change my meal plan: ' }

// With no plan yet, the chat opens ready to ask for one.
export const NEW_PLAN_STATE: ChatLocationState = { prefill: 'Plan my lunches this week' }

export const PLAN_FAILED_MESSAGE = "We couldn't load your meal plan. Try again."
