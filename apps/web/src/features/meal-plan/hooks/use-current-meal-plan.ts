import { useQuery } from '@tanstack/react-query'
import { currentMealPlanQueryOptions } from '../meal-plan-api'

export function useCurrentMealPlan() {
  return useQuery(currentMealPlanQueryOptions)
}
