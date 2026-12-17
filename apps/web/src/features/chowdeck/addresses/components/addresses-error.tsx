import { Navigate } from 'react-router'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { chowdeckErrorMessage, connectPath, needsConnecting } from '../../chowdeck.utils'
import type { AddressesErrorProps } from '../addresses.types'

// A failed address call: off to connect again when the connection is gone, otherwise what went wrong.
export function AddressesError({ error, reconnectTo, onRetry }: AddressesErrorProps) {
  if (needsConnecting(error)) return <Navigate to={connectPath(reconnectTo)} replace />

  return (
    <Alert variant="destructive">
      <AlertDescription>{chowdeckErrorMessage(error)}</AlertDescription>
      {onRetry ? (
        <AlertAction>
          <Button type="button" size="sm" variant="ghost" onClick={onRetry}>
            Retry
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  )
}
