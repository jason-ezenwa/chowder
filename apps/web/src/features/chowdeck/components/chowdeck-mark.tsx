import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Chowdeck's initials in its own colours. lg leads the Connect screen, md the Connected apps card, sm the chat's connect card.
const chowdeckMarkVariants = cva(
  'flex shrink-0 items-center justify-center rounded-full bg-chowdeck tracking-[0.02em] text-chowdeck-foreground',
  {
    variants: {
      size: {
        sm: 'size-10 text-caption font-bold',
        md: 'size-12 text-tile font-bold',
        lg: 'size-14 text-doc-title font-bold',
      },
    },
    defaultVariants: { size: 'md' },
  },
)

export function ChowdeckMark({ className, size }: { className?: string } & VariantProps<typeof chowdeckMarkVariants>) {
  return (
    <span aria-hidden="true" className={cn(chowdeckMarkVariants({ size }), className)}>
      CD
    </span>
  )
}
