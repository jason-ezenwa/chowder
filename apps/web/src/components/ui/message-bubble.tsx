import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

// You: a tinted bubble on the right. Chowder: plain text, no bubble. Chat text keeps proportional figures.
const messageBubbleVariants = cva("m-0 text-reading text-foreground proportional-nums [&_strong]:font-semibold", {
  variants: {
    from: {
      user: "max-w-68 self-end rounded-[22px_22px_8px_22px] bg-user-bubble px-5 py-2.5",
      agent: "self-start px-2",
    },
  },
  defaultVariants: { from: "agent" },
})

function MessageBubble({
  className,
  from,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof messageBubbleVariants>) {
  return (
    <div
      data-slot="message-bubble"
      data-from={from ?? "agent"}
      className={cn(messageBubbleVariants({ from }), className)}
      {...props}
    />
  )
}

export { MessageBubble, messageBubbleVariants }
