import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import { useCurrentMealPlan } from '../hooks/use-current-meal-plan'
import { CHANGE_PLAN_STATE } from '../meal-plan.constants'

// The top bar's pencil, once there's a plan: changes happen in the chat, which opens ready to say what.
export function EditPlanButton() {
  const { data } = useCurrentMealPlan()
  if (!data?.plan) return null

  return (
    <Button asChild variant="secondary" size="icon-touch">
      <Link to={PATHS.home} state={CHANGE_PLAN_STATE} aria-label="Edit plan">
        <PencilSimpleIcon aria-hidden="true" />
      </Link>
    </Button>
  )
}
