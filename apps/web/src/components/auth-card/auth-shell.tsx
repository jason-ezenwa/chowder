import { CaretLeftIcon } from '@phosphor-icons/react/dist/csr/CaretLeft'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import type { AuthShellProps } from './auth-card.types'

// The signed-out screen: a top bar with a way back, then one phone-width column on every screen size.
export function AuthShell({ back = PATHS.landing, backState, barTitle, children }: AuthShellProps) {
  return (
    <div className="flex min-h-svh justify-center">
      <div className="flex w-full max-w-md flex-col px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <header className="sticky top-0 z-10 -mx-6 flex shrink-0 items-center justify-between bg-background px-4 pt-3">
          {back === false ? (
            <span aria-hidden="true" className="size-11" />
          ) : (
            <Button asChild variant="secondary" size="icon-touch">
              <Link to={back} state={backState} aria-label="Back">
                <CaretLeftIcon aria-hidden="true" />
              </Link>
            </Button>
          )}
          {barTitle ? <p className="text-bar-title">{barTitle}</p> : null}
          <span aria-hidden="true" className="size-11" />
        </header>
        <main className="flex flex-1 flex-col pt-8">{children}</main>
      </div>
    </div>
  )
}
