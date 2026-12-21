import { Outlet, ScrollRestoration } from 'react-router'
import { Wisp, WispLoader } from '@/components/brand/wisp'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'

export function RootLayout() {
  return (
    <TooltipProvider>
      <Outlet />
      <ScrollRestoration />
      <Toaster />
    </TooltipProvider>
  )
}

// Shown while the first route's loader runs, before anything else renders.
export function RootHydrateFallback() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <WispLoader />
    </div>
  )
}

// A loader failed, usually because the API is unreachable. The installed app opens offline, so it lands here then.
export function RootErrorBoundary() {
  const offline = !navigator.onLine

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center">
      <Wisp pose="oops" className="mb-2 ml-2" />
      <h1 className="text-title">{offline ? "You're offline" : 'Something went wrong'}</h1>
      <p className="text-ui text-muted-foreground">
        {offline
          ? 'Chowder needs the internet to plan and order. Connect and try again.'
          : "We couldn't load this page. Check your connection and try again."}
      </p>
      <Button variant="primary" onClick={() => window.location.reload()}>Try again</Button>
    </main>
  )
}
