import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { PATHS } from '@/lib/auth/auth.constants'
import { connectPath } from '../../chowdeck.utils'
import { useConnection } from '../../hooks/use-connection'
import { ADD_FLOW, CONNECT_FIRST } from '../addresses.constants'
import type { SavedAddressListProps } from '../addresses.types'
import { useSavedAddresses } from '../hooks/use-saved-addresses'
import { useSetDefaultAddress } from '../hooks/use-set-default-address'
import { AddressesError } from './addresses-error'
import { SavedAddressOptions } from './saved-address-options'

// Profile › Delivery addresses: picking one makes it the default at once.
export function DeliveryAddresses() {
  const { data: connection } = useConnection()

  if (!connection) {
    return (
      <div role="status" aria-label="Loading addresses" className="flex flex-col gap-3">
        <Skeleton className="h-20 w-full rounded-3xl" />
        <Skeleton className="h-20 w-full rounded-3xl" />
        <Skeleton className="mt-1 h-11 w-40 rounded-full" />
      </div>
    )
  }

  if (connection.status !== 'connected') {
    const { message, action } = CONNECT_FIRST[connection.status]

    return (
      <div className="flex flex-col items-start gap-4 px-2">
        <p className="text-reading text-muted-foreground">{message}</p>
        <Button asChild variant="primary">
          <Link to={connectPath(PATHS.deliveryAddresses)}>{action}</Link>
        </Button>
      </div>
    )
  }

  return <SavedAddressList defaultId={connection.defaultAddress?.id ?? null} />
}

function SavedAddressList({ defaultId }: SavedAddressListProps) {
  const navigate = useNavigate()
  const savedAddresses = useSavedAddresses()
  const { mutate: saveDefault, variables: saving, isPending: savingDefault, error: saveError } = useSetDefaultAddress()

  // The pick shows while it saves; a failed save falls back to the stored default.
  const selected = savingDefault && saving !== undefined ? saving : defaultId

  return (
    <div className="flex flex-col gap-3">
      <SavedAddressOptions
        query={savedAddresses}
        reconnectTo={PATHS.deliveryAddresses}
        value={selected}
        onChange={(id) => {
          if (id !== selected) saveDefault(id)
        }}
      />
      {saveError ? <AddressesError error={saveError} reconnectTo={PATHS.deliveryAddresses} /> : null}
      <div className="mt-1">
        <Button type="button" onClick={() => navigate(PATHS.addAddress, { state: ADD_FLOW })}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Add an address
        </Button>
      </div>
    </div>
  )
}
