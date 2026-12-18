import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import type { LandingCtasProps } from '../landing.types'

// A signed-out visitor gets sign-up and sign-in, a signed-in one goes straight to the chat.
export function LandingCtas({ signedIn, className }: LandingCtasProps) {
  return (
    <div className={cn('flex flex-col items-stretch gap-2', className)}>
      {signedIn ? (
        <Button asChild variant="primary">
          <Link to={PATHS.home}>Open Chowder</Link>
        </Button>
      ) : (
        <>
          <Button asChild variant="primary">
            <Link to={PATHS.signUp}>Get started</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to={PATHS.signIn}>I already have an account</Link>
          </Button>
        </>
      )}
    </div>
  )
}
