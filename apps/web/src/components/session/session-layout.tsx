import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// A session page: the page header over a body that fills the screen above the nav.
function SessionFrame({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="session-frame" className={cn('flex h-[calc(100svh-var(--nav-space))] flex-col', className)} {...props} />
}

// The page's title, centred over the chat.
function SessionHeader({ className, ...props }: ComponentProps<'header'>) {
  return (
    <header
      data-slot="session-header"
      className={cn('flex h-13 shrink-0 items-center justify-center px-4 text-wordmark text-foreground', className)}
      {...props}
    />
  )
}

function SessionBody({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="session-body" className={cn('flex min-h-0 flex-1', className)} {...props} />
}

export { SessionFrame, SessionHeader, SessionBody }
