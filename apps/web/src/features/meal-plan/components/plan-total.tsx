import { formatKobo } from '@/lib/format-kobo'
import type { PlanTotalProps } from '../meal-plan.types'
import { lunchesLine } from '../meal-plan.utils'

// The week's estimated spend, above its days.
export function PlanTotal({ plan }: PlanTotalProps) {
  return (
    <div className="flex flex-col px-2">
      <h2 className="text-group-label">This week</h2>
      <p className="mt-1.5 text-headline">{formatKobo(plan.total)}</p>
      <p className="mt-1 text-caption text-muted-foreground">{lunchesLine(plan.days.length)}</p>
    </div>
  )
}
