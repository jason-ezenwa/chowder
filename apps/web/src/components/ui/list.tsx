import * as React from "react"
import { CaretRightIcon } from "@phosphor-icons/react/dist/csr/CaretRight"
import { Slot } from "radix-ui"
import { cn } from "@/lib/utils"
import { Skeleton } from "./skeleton"
import { iconToneVariants, type IconTone } from "./icon-tile"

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
        "flex min-h-14 items-center gap-3 py-2 text-foreground outline-none not-first:border-t focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring has-[[data-slot=list-row-icon][data-variant=tile],[data-slot=list-row-description]]:min-h-16 has-[[data-slot=list-row-icon][data-variant=thumb]]:py-3",
        className
      )}
      {...props}
    />
  )
}

// A row's icon: a 40px tile, the bare brand-blue icon (brand), or a 56px photo or its stand-in (thumb).
// tone: an icon accent on its tint in place of the neutral fill.
function ListRowIcon({
  className,
  variant = "tile",
  tone,
  ...props
}: React.ComponentProps<"span"> & { variant?: "tile" | "brand" | "thumb"; tone?: IconTone }) {
  return (
    <span
      data-slot="list-row-icon"
      data-variant={variant}
      data-tone={tone}
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center [&_svg:not([class*='size-'])]:size-5",
        variant === "tile" && cn("size-10 rounded-icon-tile", iconToneVariants({ tone })),
        variant === "brand" && "text-primary [&_svg:not([class*='size-'])]:size-[22px]",
        variant === "thumb" &&
          cn(
            "size-14 overflow-hidden rounded-icon-tile [&_img]:size-full [&_img]:object-cover [&_svg:not([class*='size-'])]:size-6",
            tone ? iconToneVariants({ tone }) : "bg-fill text-icon"
          ),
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

// Holds the description's line while it loads, so the row doesn't grow when the text arrives.
function ListRowDescriptionSkeleton({ className }: { className?: string }) {
  return (
    <span data-slot="list-row-description-skeleton" aria-hidden="true" className="flex h-5 items-center">
      <Skeleton className={cn("h-3.5 w-32", className)} />
    </span>
  )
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
// figure: a price or total in full ink, read alongside the title.
function ListRowValue({
  className,
  variant = "soft",
  ...props
}: React.ComponentProps<"span"> & { variant?: "soft" | "figure" }) {
  return (
    <span
      data-slot="list-row-value"
      data-variant={variant}
      className={cn(
        "flex shrink-0 items-center gap-1 [&_svg:not([class*='size-'])]:size-[18px]",
        variant === "soft" ? "text-reading text-muted-foreground" : "text-reading-strong text-foreground",
        className
      )}
      {...props}
    />
  )
}

function ListRowCaret({ className }: { className?: string }) {
  return <CaretRightIcon aria-hidden="true" className={cn("size-[18px] shrink-0 text-icon", className)} />
}

export { List, ListRow, ListRowIcon, ListRowContent, ListRowTitle, ListRowDescription, ListRowDescriptionSkeleton, ListRowValue, ListRowCaret }
