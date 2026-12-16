import { PageHeader } from '@/components/app-frame/page-header'
import { EditPlanButton } from '@/features/meal-plan/components/edit-plan-button'
import { MealPlanView } from '@/features/meal-plan/components/meal-plan-view'
import { PATHS } from '@/lib/auth/auth.constants'

export function MealPlanPage() {
  return (
    <>
      <PageHeader title="Meal plan" back={PATHS.profile} actions={<EditPlanButton />} />
      <div className="px-4 pt-6 pb-6">
        <MealPlanView />
      </div>
    </>
  )
}
