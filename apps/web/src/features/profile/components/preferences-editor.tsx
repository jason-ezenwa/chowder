import type { Tastes } from '@chowder/contracts'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { TastePickers } from '@/features/tastes/components/taste-pickers'
import { changedTastes } from '../profile.utils'
import { useProfile } from '../hooks/use-profile'
import { useUpdateTastes } from '../hooks/use-update-tastes'

// Diet and leave-out chips held in place while the profile loads.
const PREFERENCE_CHIP_WIDTHS = [
  ['w-36', 'w-20', 'w-28', 'w-32'],
  ['w-20', 'w-24', 'w-24', 'w-16', 'w-28'],
]

// The tastes, saved as each one changes.
export function PreferencesEditor() {
  const { data: profile, isPending, isError } = useProfile()
  const { mutate: saveTastes } = useUpdateTastes()

  if (isPending) {
    return (
      <div role="status" aria-label="Loading preferences" className="flex flex-col gap-6">
        {PREFERENCE_CHIP_WIDTHS.map((chips, group) => (
          <div key={group} className="flex flex-col gap-2">
            <Skeleton className="h-4 w-24" />
            <div className="flex flex-wrap gap-2">
              {chips.map((width, chip) => (
                <Skeleton key={chip} className={cn('h-10 rounded-xl', width)} />
              ))}
            </div>
          </div>
        ))}
        <div className="flex flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-12 w-full rounded-full" />
        </div>
      </div>
    )
  }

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
