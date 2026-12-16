import * as React from "react"
import { cn } from "@/lib/utils"
import { RadioGroup as RadioGroupPrimitive } from "radix-ui"

// Pick one value from a few, such as a usual spend. An outlined track; the selected segment fills with the brand tint.
function SegmentedControl({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="segmented-control"
      orientation="horizontal"
      className={cn(
        "grid w-full auto-cols-fr grid-flow-col gap-1 rounded-3xl border border-border p-1 tabular-nums",
        className
      )}
      {...props}
    />
  )
}

function SegmentedControlItem({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="segmented-control-item"
      className={cn(
        "inline-flex h-10 min-w-0 items-center justify-center rounded-xl px-3 text-tab whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 data-[state=checked]:bg-brand-tint data-[state=checked]:font-semibold data-[state=checked]:text-brand-ink",
        className
      )}
      {...props}
    />
  )
}

export { SegmentedControl, SegmentedControlItem }
