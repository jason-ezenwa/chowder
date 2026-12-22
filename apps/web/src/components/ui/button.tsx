import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"
import { Slot } from "radix-ui"
import { Spinner } from "@/components/ui/spinner"

// Sky buttons are pills. Primary is the only blue fill, one per screen, never with an icon.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent text-button whitespace-nowrap transition-colors select-none active:not-aria-[haspopup]:translate-y-[0.5px] disabled:pointer-events-none disabled:not-data-loading:opacity-45 data-loading:[&_[data-icon=inline-start]:not([data-slot=spinner])]:hidden aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground hover:bg-primary-hover",
        // Outline pill on a hairline.
        secondary:
          "border-border bg-secondary text-secondary-foreground hover:bg-secondary-hover aria-expanded:bg-secondary-hover",
        // Secondary with a darker 1px line, for the mist ground, where the hairline gets lost.
        "secondary-strong":
          "border-[1px] border-border-strong bg-secondary text-secondary-foreground hover:bg-secondary-hover aria-expanded:bg-secondary-hover",
        // The text button: low-stakes actions such as "Not now".
        ghost:
          "text-foreground hover:bg-accent aria-expanded:bg-accent",
        // Red text only.
        destructive:
          "text-destructive hover:bg-destructive-tint",
        link: "text-foreground underline underline-offset-3 hover:text-primary",
        // Brand tint, as a selected chip reads. For a toggle that is on.
        brand: "bg-brand-tint text-brand-ink hover:bg-brand-tint/80",
        // A surface pill that offers something to say, such as the chat's suggestions. A bare icon is muted; one in an IconTile keeps its tone.
        suggestion: "surface text-reading text-foreground hover:bg-secondary-hover [&>svg]:text-muted-foreground",
      },
      size: {
        default:
          "h-control gap-2 px-4 has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5",
        sm: "h-control-sm gap-1.5 px-3.5 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-4",
        lg: "h-control-lg gap-2 px-6 text-button-lg has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        // 44px tap target.
        touch: "h-11 gap-2 px-4",
        xl: "h-control-lg gap-2 px-7 text-button-lg",
        // 48px, roomier than the default: a suggestion pill.
        pill: "h-12 gap-2.5 px-5",
        // A suggestion pill led by its icon in a 32px tint circle, which sits 8px from the left edge.
        "pill-icon": "h-12 gap-2.5 pr-5 pl-2",
        icon: "size-control",
        "icon-sm": "size-control-sm [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "size-control-lg [&_svg:not([class*='size-'])]:size-[22px]",
        // The 44px touch target in the phone top bar.
        "icon-touch": "size-11 [&_svg:not([class*='size-'])]:size-5",
        // A round button floating over content, such as the chat's jump to the latest message: a soft blur over
        // white, so it reads as a button while the text behind still shows through.
        "icon-float": "size-control border border-border bg-card/70 text-foreground backdrop-blur-xs",
      },
      // start: a full-width button at the top of a list, such as New session in the sidebar.
      align: {
        center: "",
        start: "justify-start",
      },
    },
    compoundVariants: [
      // Primary is the 52px pill at its default size, with the 17px label.
      { variant: "primary", size: "default", className: "h-control-lg px-6 text-button-lg" },
      // A blue icon button, such as the composer's send, sits flat inside its field.
      { variant: "primary", size: ["icon", "icon-sm", "icon-lg", "icon-touch"], className: "shadow-none" },
      // Sizes add side padding and height, but a link sits flush with the text around it.
      { variant: "link", className: "h-auto px-0" },
      // Text and destructive buttons sit closer to their neighbours than a filled pill.
      { variant: ["ghost", "destructive"], size: "default", className: "px-3" },
      // Start aligned, the icon and label line up with the nav items below.
      {
        size: "default",
        align: "start",
        className: "gap-3 rounded-lg px-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-5",
      },
    ],
    defaultVariants: {
      variant: "secondary",
      size: "default",
      align: "center",
    },
  }
)

// loading disables the button and swaps the leading icon for a spinner.
function Button({
  className,
  variant = "secondary",
  size = "default",
  align = "center",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    loading?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-align={align}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(buttonVariants({ variant, size, align, className }))}
      {...props}
    >
      {/* Slot needs its one child alone, so asChild never gets the spinner. */}
      {asChild ? (
        children
      ) : (
        <>
          {loading ? <Spinner data-icon="inline-start" aria-hidden="true" className="text-current" /> : null}
          {children}
        </>
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
