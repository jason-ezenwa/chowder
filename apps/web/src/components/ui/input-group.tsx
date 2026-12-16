import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

import { Input } from "@/components/ui/input"

// lg: the composer look, a 56px surface pill with its actions inside, such as the chat's message field.
function InputGroup({ className, size = "default", ...props }: React.ComponentProps<"div"> & { size?: "default" | "lg" }) {
  return (
    <div
      data-slot="input-group"
      data-size={size}
      role="group"
      className={cn(
        "data-[size=lg]:surface data-[size=lg]:h-field-lg data-[size=lg]:gap-1 data-[size=lg]:rounded-full data-[size=lg]:pr-1.5 data-[size=lg]:pl-1 data-[size=lg]:[&>[data-align=inline-start]]:pl-4",
        "group/input-group not-data-[size=lg]:surface relative flex h-field w-full min-w-0 items-center rounded-field transition-colors outline-none has-disabled:opacity-45 has-[[data-slot=input-group-control]:focus-visible]:outline-2 has-[[data-slot=input-group-control]:focus-visible]:outline-offset-2 has-[[data-slot=input-group-control]:focus-visible]:outline-ring has-[[data-slot][aria-invalid=true]]:border-destructive has-[[data-slot][aria-invalid=true]]:ring-3 has-[[data-slot][aria-invalid=true]]:ring-destructive-tint has-[>[data-align=inline-end]]:[&>input]:pr-1.5 has-[>[data-align=inline-start]]:[&>input]:pl-1.5",
        className
      )}
      {...props}
    />
  )
}

const inputGroupAddonVariants = cva(
  "flex h-auto cursor-text items-center justify-center gap-2 text-caption text-muted-foreground select-none [&>svg:not([class*='size-'])]:size-5",
  {
    variants: {
      align: {
        "inline-start":
          "order-first pl-4",
        "inline-end":
          "order-last pr-4",
      },
    },
    defaultVariants: {
      align: "inline-start",
    },
  }
)

function InputGroupAddon({
  className,
  align = "inline-start",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof inputGroupAddonVariants>) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("button")) {
          return
        }

        e.currentTarget.parentElement?.querySelector("input")?.focus()
      }}
      {...props}
    />
  )
}

function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "flex items-center gap-2 text-caption text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function InputGroupInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <Input
      data-slot="input-group-control"
      className={cn(
        "flex-1 rounded-none border-0 bg-transparent focus-visible:outline-none aria-invalid:ring-0 disabled:bg-transparent",
        className
      )}
      {...props}
    />
  )
}


export { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText }
