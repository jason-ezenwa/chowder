import * as React from "react"
import { cn } from "@/lib/utils"

// A 52px solid white field with a line border, radius 18.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "not-data-[slot=input-group-control]:surface h-field w-full min-w-0 rounded-field px-4 text-field text-foreground transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-small-strong file:text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive-tint",
        className
      )}
      {...props}
    />
  )
}

export { Input }
