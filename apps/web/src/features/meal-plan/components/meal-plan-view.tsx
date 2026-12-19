import { Link } from 'react-router'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ListSkeleton } from '@/components/ui/list'
import { Skeleton } from '@/components/ui/skeleton'
import { PATHS } from '@/lib/auth/auth.constants'
import { useCurrentMealPlan } from '../hooks/use-current-meal-plan'
import { NEW_PLAN_STATE, PLAN_FAILED_MESSAGE } from '../meal-plan.constants'
import { PlanRows } from './plan-rows'
import { PlanTotal } from './plan-total'

// Profile › Meal plan: this week's total, then a row a day. With no plan, the way to ask for one.
export function MealPlanView() {
  const { data, error, refetch } = useCurrentMealPlan()

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{PLAN_FAILED_MESSAGE}</AlertDescription>
        <AlertAction>
          <Button type="button" size="sm" variant="ghost" onClick={() => void refetch()}>
            Retry
          </Button>
        </AlertAction>
      </Alert>
    )
  }

  if (!data) {
    return (
      <div role="status" aria-label="Loading meal plan" className="flex flex-col gap-5">
        <div className="flex flex-col gap-2 px-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-32" />
          <Skeleton className="h-3.5 w-24" />
        </div>
        <ListSkeleton rows={5} lead="label" value="figure" />
      </div>
    )
  }

  if (!data.plan) {
    return (
      <div className="flex flex-col items-start gap-4 px-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-reading-strong">No meal plan yet</h2>
          <p className="text-reading text-muted-foreground">Ask in the chat and your week of lunches shows up here.</p>
        </div>
        <Button asChild variant="primary">
          <Link to={PATHS.home} state={NEW_PLAN_STATE}>
            Plan my week
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <PlanTotal plan={data.plan} />
      <PlanRows days={data.plan.days} />
    </div>
  )
}
