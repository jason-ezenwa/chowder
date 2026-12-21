import { CalendarIcon } from '@phosphor-icons/react/dist/csr/Calendar'
import { SignOutIcon } from '@phosphor-icons/react/dist/csr/SignOut'
import { SlidersHorizontalIcon } from '@phosphor-icons/react/dist/csr/SlidersHorizontal'
import { Link } from 'react-router'
import {
  List,
  ListRow,
  ListRowCaret,
  ListRowContent,
  ListRowDescription,
  ListRowDescriptionSkeleton,
  ListRowIcon,
  ListRowTitle,
} from '@/components/ui/list'
import { ChowdeckLinks } from '@/features/chowdeck/components/chowdeck-links'
import { InstallAppLink } from '@/features/install-app/components/install-app-link'
import { useCurrentMealPlan } from '@/features/meal-plan/hooks/use-current-meal-plan'
import { mealPlanSummary } from '@/features/meal-plan/meal-plan.utils'
import { tastesSummary } from '@/features/tastes/tastes.utils'
import { useSignOut } from '@/hooks/use-sign-out'
import { PATHS } from '@/lib/auth/auth.constants'
import { useProfile } from '../hooks/use-profile'

// The rows under the profile header: the meal plan and Preferences, each summed up in a line, Chowdeck, installing the app, then sign out.
export function ProfileLinks() {
  const { data: profile, isPending: profilePending } = useProfile()
  const { data: mealPlan, isPending: mealPlanPending } = useCurrentMealPlan()
  const signOut = useSignOut()

  return (
    <>
      <List>
        <ListRow asChild>
          <Link to={PATHS.mealPlan}>
            <ListRowIcon tone="blue">
              <CalendarIcon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>Meal plan</ListRowTitle>
              {mealPlan ? (
                <ListRowDescription>{mealPlanSummary(mealPlan.plan)}</ListRowDescription>
              ) : mealPlanPending ? (
                <ListRowDescriptionSkeleton />
              ) : null}
            </ListRowContent>
            <ListRowCaret />
          </Link>
        </ListRow>
        <ListRow asChild>
          <Link to={PATHS.preferences}>
            <ListRowIcon>
              <SlidersHorizontalIcon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>Preferences</ListRowTitle>
              {profile ? (
                <ListRowDescription>{tastesSummary(profile)}</ListRowDescription>
              ) : profilePending ? (
                <ListRowDescriptionSkeleton />
              ) : null}
            </ListRowContent>
            <ListRowCaret />
          </Link>
        </ListRow>
      </List>
      <ChowdeckLinks />
      <InstallAppLink />
      <List>
        <ListRow asChild>
          <button type="button" className="text-left" onClick={() => void signOut()}>
            <ListRowIcon tone="red">
              <SignOutIcon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>Sign out</ListRowTitle>
            </ListRowContent>
          </button>
        </ListRow>
      </List>
    </>
  )
}
