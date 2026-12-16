import * as React from "react"
import { cn } from "@/lib/utils"
import { Tabs as TabsPrimitive } from "radix-ui"

function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={cn("flex flex-col gap-2", className)} {...props} />
}

// Tabs on an outlined track, as segments are; the selected tab fills with the neutral fill. `fill` stretches the tabs across the width, as on phones.
function TabsList({
  className,
  fill = false,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { fill?: boolean }) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      data-fill={fill || undefined}
      className={cn(
        "group/tabs-list inline-flex w-fit items-center gap-1 rounded-full border border-border p-1 data-fill:flex data-fill:w-full",
        className
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-tab whitespace-nowrap text-muted-foreground transition-colors outline-none group-data-fill/tabs-list:flex-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-45 data-[state=active]:bg-fill data-[state=active]:font-semibold data-[state=active]:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn("flex-1 outline-none", className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
