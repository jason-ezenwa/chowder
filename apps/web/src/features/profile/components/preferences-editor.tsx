import type { Tastes } from '@chowder/contracts'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { TastePickers } from '@/features/tastes/components/taste-pickers'
import { changedTastes } from '../profile.utils'
import { useProfile } from '../hooks/use-profile'
import { useUpdateTastes } from '../hooks/use-update-tastes'

// The tastes, saved as each one changes.
export function PreferencesEditor() {
  const { data: profile, isPending, isError } = useProfile()
  const { mutate: saveTastes } = useUpdateTastes()

  if (isPending) return <Skeleton className="h-64 w-full" />

  if (isError || !profile) {
    return (
      <Alert variant="destructive">
        <AlertDescription>We couldn't load your preferences. Refresh to try again.</AlertDescription>
      </Alert>
    )
  }

  function change(next: Tastes) {
    if (!profile) return
    const changed = changedTastes(profile, next)
    if (changed) saveTastes(changed)
  }

  return (
    <TastePickers
      value={{ diets: profile.diets, leaveOut: profile.leaveOut, usualSpend: profile.usualSpend }}
      onChange={change}
    />
  )
}
