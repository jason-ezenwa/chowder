import { Outlet, useMatch } from 'react-router'
import { AppNav } from '@/components/app-frame/app-nav'
import { PATHS } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'

// The signed-in frame: a centred column over the fixed nav, full width on the chat for its
// outputs. `--nav-space` is the room the nav takes, for a page that sizes itself to the screen.
export function AppLayout() {
  const inChat = useMatch(PATHS.home) !== null

  return (
    <div className="flex min-h-svh flex-col bg-background [--nav-space:calc(54px+max(26px,env(safe-area-inset-bottom)))]">
      <main className={cn('mx-auto flex w-full flex-1 flex-col pb-(--nav-space)', !inChat && 'max-w-180')}>
        <Outlet />
      </main>
      <AppNav className="fixed inset-x-0 bottom-0 z-20" />
    </div>
  )
}
