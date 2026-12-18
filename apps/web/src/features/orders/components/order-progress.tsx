import { ORDER_STEPS } from '@chowder/contracts'
import { cn } from '@/lib/utils'
import type { OrderProgressProps } from '../orders.types'

// Four bars, lit up to the furthest step the order has reached.
export function OrderProgress({ step: reached }: OrderProgressProps) {
  return (
    <ol aria-label="Progress" className="grid grid-cols-4 gap-1 text-left">
      {ORDER_STEPS.map((step, index) => (
        <li key={step.label} className="flex flex-col gap-2" aria-current={index === reached ? 'step' : undefined}>
          <span className={cn('h-1 rounded-full', index <= reached ? 'bg-primary' : 'bg-border')} />
          <span className={cn('text-caption', index <= reached ? 'text-foreground' : 'text-muted-foreground', index === reached && 'font-semibold')}>
            {step.label}
          </span>
        </li>
      ))}
    </ol>
  )
}
