import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// An icon's colour and the tint behind it. Neutral is the grey fill most icons sit on. An accent says what a
// thing is (a dish, a restaurant, the rider), always as the icon on a tint of its own hue, never a large fill.
const iconToneVariants = cva("", {
  variants: {
    tone: {
      neutral: "bg-fill text-foreground",
      orange: "bg-accent-orange-tint text-accent-orange",
      green: "bg-accent-green-tint text-accent-green",
      violet: "bg-accent-violet-tint text-accent-violet",
      blue: "bg-accent-blue-tint text-accent-blue",
      red: "bg-accent-red-tint text-accent-red",
    },
  },
  defaultVariants: { tone: "neutral" },
})

type IconTone = NonNullable<VariantProps<typeof iconToneVariants>["tone"]>

// A circle holding one icon on its tone's tint: 32px in a pill, 36px beside a title, 40px in a timeline.
// outline: a step not reached yet, on the surface with a hairline and a muted icon.
const iconTileVariants = cva(
  "flex shrink-0 items-center justify-center rounded-full",
  {
    variants: {
      size: {
        sm: "size-8 [&_svg:not([class*='size-'])]:size-[18px]",
        md: "size-9 [&_svg:not([class*='size-'])]:size-5",
        lg: "size-10 [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: { size: "md" },
  }
)

function IconTile({
  className,
  tone = "neutral",
  size,
  outline = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof iconTileVariants> & { tone?: IconTone; outline?: boolean }) {
  return (
    <span
      data-slot="icon-tile"
      data-tone={tone}
      aria-hidden="true"
      className={cn(
        iconTileVariants({ size }),
        outline ? "surface text-icon" : iconToneVariants({ tone }),
        className
      )}
      {...props}
    />
  )
}

export { IconTile, iconToneVariants, type IconTone }
