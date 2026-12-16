import * as React from "react"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

// The flat bar at the foot of the signed-in app, on the ground: equal items, each an icon and a label.
function BottomNav({ className, ...props }: React.ComponentProps<"nav">) {
  return (
    <nav
      data-slot="bottom-nav"
      className={cn("grid auto-cols-fr grid-flow-col gap-2 bg-background px-6 pt-2 pb-[max(26px,env(safe-area-inset-bottom))]", className)}
      {...props}
    />
  )
}

// One destination. The current one, marked with aria-current="page", sits on the brand tint in brand ink.
// asChild renders it as the link it wraps.
function BottomNavItem({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"a"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "a"

  return (
    <Comp
      data-slot="bottom-nav-item"
      className={cn(
        "flex h-11.5 min-w-0 items-center justify-center gap-2 rounded-full text-tab text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-[current=page]:bg-brand-tint aria-[current=page]:font-semibold aria-[current=page]:text-brand-ink [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
        className
      )}
      {...props}
    />
  )
}

export { BottomNav, BottomNavItem }
