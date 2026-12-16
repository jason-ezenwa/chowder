import { cn } from '@/lib/utils'
import { chowdeckMarkVariants } from '../chowdeck.constants'
import type { ChowdeckMarkProps } from '../chowdeck.types'

export function ChowdeckMark({ className, size }: ChowdeckMarkProps) {
  return (
    <span aria-hidden="true" className={cn(chowdeckMarkVariants({ size }), className)}>
      CD
    </span>
  )
}
