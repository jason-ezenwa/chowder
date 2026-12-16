import { Link, useLoaderData } from 'react-router'
import { AuthPanel } from '@/components/auth-card/auth-panel'
import { Button } from '@/components/ui/button'
import { exitPath, retryPath } from '../../chowdeck.utils'
import { CALLBACK_FAILURES } from '../connect.constants'
import type { CallbackLoaderData } from '../connect.types'

// Shown when Chowdeck's sign-in didn't finish; success never renders, as the loader moves on to the picker.
export function CallbackFailed() {
  const { failure, returnTo } = useLoaderData<CallbackLoaderData>()
  const { title, description } = CALLBACK_FAILURES[failure]

  return (
    <AuthPanel
      title={title}
      description={description}
      actions={
        <>
          <Button asChild variant="primary">
            <Link to={retryPath(returnTo)} replace>
              Try again
            </Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to={exitPath(returnTo)} replace>
              Not now
            </Link>
          </Button>
        </>
      }
    />
  )
}
