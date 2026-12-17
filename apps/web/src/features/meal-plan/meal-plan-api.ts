import type { MealPlanResponse } from '@chowder/contracts'
import { queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api/api-fetch'
import { MEAL_PLAN_QUERY_KEYS } from './meal-plan.constants'

// Fetched each time the page opens, since the agent changes the plan from the chat.
export const currentMealPlanQueryOptions = queryOptions({
  queryKey: MEAL_PLAN_QUERY_KEYS.current,
  queryFn: () => apiFetch<MealPlanResponse>('/api/meal-plans/current'),
})
