import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"

// Status pills naming where something stands. live is the larger solid pill for an order in motion.
const badgeVariants = cva(
  "inline-flex h-6 w-fit shrink-0 items-center gap-1.5 rounded-full px-2.5 text-pill whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3.5",
  {
    variants: {
      variant: {
        ready: "bg-status-ready text-status-ready-foreground",
        working: "bg-status-working text-status-working-foreground",
        neutral: "bg-muted text-muted-foreground",
        brand: "bg-brand-tint text-brand-ink before:size-1.5 before:rounded-full before:bg-brand",
        live: "border border-border bg-popover h-10 gap-2 px-4 text-button [&>svg]:size-5",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
)

function Badge({
  className,
  variant = "neutral",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
