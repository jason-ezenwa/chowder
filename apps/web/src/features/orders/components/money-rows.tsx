import { formatKobo } from '@/lib/format-kobo'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import type { MoneyRowsProps } from '../orders.types'
import { lineLabel } from '../orders.utils'

// Each line, then each fee in soft ink.
export function MoneyRows({ lines, fees }: MoneyRowsProps) {
  return (
    <dl className="flex flex-col gap-1 tabular-nums">
      {lines.map((line, index) => (
        <div key={`line-${index}`} className="flex justify-between gap-4 text-reading">
          <dt>{lineLabel(line)}</dt>
          <dd>{formatKobo(line.price)}</dd>
        </div>
      ))}
      {fees.map((fee, index) => (
        <div key={`fee-${index}`} className="flex justify-between gap-4 text-reading text-muted-foreground">
          <dt>{fee.label}</dt>
          <dd>{formatKobo(fee.amount)}</dd>
        </div>
      ))}
    </dl>
  )
}

// Two lines and a fee, held in place while an order loads.
export function MoneyRowsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2.5 py-0.5">
      {['w-44', 'w-36', 'w-24'].map((width) => (
        <div key={width} className="flex justify-between gap-4">
          <Skeleton className={cn('h-4 max-w-full', width)} />
          <Skeleton className="h-4 w-14" />
        </div>
      ))}
    </div>
  )
}
