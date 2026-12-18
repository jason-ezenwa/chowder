import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import type { LandingCtasProps } from '../landing.types'

// White on the blue: a signed-out visitor gets sign-up and sign-in, a signed-in one goes straight to the chat.
export function LandingCtas({ signedIn, className }: LandingCtasProps) {
  return (
    <div className={cn('flex flex-col items-stretch gap-2', className)}>
      {signedIn ? (
        <Button asChild variant="primary" className="h-14 bg-brand-foreground text-brand hover:bg-brand-foreground/90">
          <Link to={PATHS.home}>Open Chowder</Link>
        </Button>
      ) : (
        <>
          <Button asChild variant="primary" className="h-14 bg-brand-foreground text-brand hover:bg-brand-foreground/90">
            <Link to={PATHS.signUp}>Get started</Link>
          </Button>
          <Button asChild variant="ghost" className="text-brand-foreground hover:bg-brand-foreground/10">
            <Link to={PATHS.signIn}>I already have an account</Link>
          </Button>
        </>
      )}
    </div>
  )
}
