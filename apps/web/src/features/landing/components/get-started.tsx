import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import type { GetStartedProps } from '../landing.types'

// The same for everyone, signed in or not: sign-up sends a signed-in visitor on to the chat.
export function GetStarted({ className }: GetStartedProps) {
  return (
    <Button asChild variant="primary" className={cn('w-full', className)}>
      <Link to={PATHS.signUp}>Get started</Link>
    </Button>
  )
}
