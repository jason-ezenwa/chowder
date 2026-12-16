import { BowlFoodIcon } from '@phosphor-icons/react/dist/csr/BowlFood'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// The logo: Phosphor's bowl of food, filled white, on a brand-blue rounded square.
// sm sits beside the wordmark, lg leads the welcome screen.
const markVariants = cva('flex shrink-0 items-center justify-center bg-brand text-brand-foreground', {
  variants: {
    size: {
      sm: 'size-8 rounded-[10px] [&>svg]:size-4.5',
      md: 'size-12 rounded-[15px] [&>svg]:size-6',
      lg: 'size-16 rounded-[20px] [&>svg]:size-8',
    },
  },
  defaultVariants: { size: 'sm' },
})

export function Mark({ className, size }: { className?: string } & VariantProps<typeof markVariants>) {
  return (
    <span aria-hidden="true" data-slot="mark" className={cn(markVariants({ size }), className)}>
      <BowlFoodIcon weight="fill" />
    </span>
  )
}
