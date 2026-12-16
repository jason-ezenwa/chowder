import * as React from "react"
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"

// A surface card of rows split by hairlines, such as the groups on the profile. Figures inside are tabular.
function List({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="list"
      className={cn("surface flex flex-col rounded-2xl px-5 py-1 text-foreground tabular-nums", className)}
      {...props}
    />
  )
}

// One row: an optional icon tile, a title and a detail line, and a trailing value or caret.
// asChild renders it as the link or button it wraps.
function ListRow({
  className,
  asChild = false,
  ...props
}: React.ComponentProps<"div"> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "div"

  return (
    <Comp
      data-slot="list-row"
      className={cn(
        "flex min-h-14 items-center gap-3 py-2 text-foreground outline-none not-first:border-t focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring has-[[data-slot=list-row-icon][data-variant=tile],[data-slot=list-row-description]]:min-h-16",
        className
      )}
      {...props}
    />
  )
}

// The 40px tile on the neutral fill that holds a row's icon. brand: the bare
// icon in brand blue, for a short list of what the app does, as on the welcome.
function ListRowIcon({
  className,
  variant = "tile",
  ...props
}: React.ComponentProps<"span"> & { variant?: "tile" | "brand" }) {
  return (
    <span
      data-slot="list-row-icon"
      data-variant={variant}
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center [&_svg:not([class*='size-'])]:size-5",
        variant === "tile"
          ? "size-10 rounded-icon-tile bg-fill text-foreground"
          : "text-primary [&_svg:not([class*='size-'])]:size-[22px]",
        className
      )}
      {...props}
    />
  )
}

function ListRowContent({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="list-row-content" className={cn("flex min-w-0 flex-1 flex-col", className)} {...props} />
}

function ListRowTitle({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="list-row-title" className={cn("text-reading-strong", className)} {...props} />
}

function ListRowDescription({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="list-row-description"
      className={cn("text-caption text-muted-foreground", className)}
      {...props}
    />
  )
}

// A trailing value in soft ink, such as "12:30 pm", optionally followed by a caret.
function ListRowValue({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="list-row-value"
      className={cn("flex shrink-0 items-center gap-1 text-reading text-muted-foreground [&_svg:not([class*='size-'])]:size-[18px]", className)}
      {...props}
    />
  )
}

function ListRowCaret({ className }: { className?: string }) {
  return <CaretRightIcon aria-hidden="true" className={cn("size-[18px] shrink-0 text-icon", className)} />
}

export { List, ListRow, ListRowIcon, ListRowContent, ListRowTitle, ListRowDescription, ListRowValue, ListRowCaret }
