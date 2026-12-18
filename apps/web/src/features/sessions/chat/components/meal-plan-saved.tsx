import { CalendarIcon } from '@phosphor-icons/react/dist/csr/Calendar'
import { Link } from 'react-router'
import { List, ListRow, ListRowCaret, ListRowContent, ListRowDescription, ListRowIcon, ListRowTitle } from '@/components/ui/list'
import { weekOfLabel } from '@/features/meal-plan/meal-plan.utils'
import { PATHS } from '@/lib/auth/auth.constants'
import { formatKobo } from '@/lib/format-kobo'
import type { MealPlanSavedProps } from '../chat.types'

// After "Saved your meal plan": the way to the plan in Profile.
export function MealPlanSaved({ plan }: MealPlanSavedProps) {
  return (
    <List className="md:max-w-90">
      <ListRow asChild>
        <Link to={PATHS.mealPlan}>
          <ListRowIcon tone="blue">
            <CalendarIcon />
          </ListRowIcon>
          <ListRowContent>
            <ListRowTitle>Meal plan</ListRowTitle>
            <ListRowDescription>
              {weekOfLabel(plan.weekOf)} · {formatKobo(plan.total)}
            </ListRowDescription>
          </ListRowContent>
          <ListRowCaret />
        </Link>
      </ListRow>
    </List>
  )
}
