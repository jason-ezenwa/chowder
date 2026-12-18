import { formatKobo } from '@/lib/format-kobo'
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
