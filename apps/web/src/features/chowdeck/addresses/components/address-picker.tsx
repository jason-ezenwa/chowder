import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle'
import { PlusIcon } from '@phosphor-icons/react/dist/csr/Plus'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { PATHS } from '@/lib/auth/auth.constants'
import { addressPickerPath, afterAddressPicked, exitState, forgetChatPrefill } from '../../chowdeck.utils'
import { useConnection } from '../../hooks/use-connection'
import type { AddFlowState, AddressPickerProps } from '../addresses.types'
import { addedAddressIdFrom, initialSelection } from '../addresses.utils'
import { useSavedAddresses } from '../hooks/use-saved-addresses'
import { useSetDefaultAddress } from '../hooks/use-set-default-address'
import { AddressesError } from './addresses-error'
import { SavedAddressOptions } from './saved-address-options'

// "Where should food go?": the last step of connecting, which saves the default address. Back in the chat,
// the composer opens with the message the connect card answered.
export function AddressPicker({ returnTo }: AddressPickerProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const { data: connection } = useConnection()
  const savedAddresses = useSavedAddresses()
  const { mutate: saveDefault, isPending: saving, error: saveError } = useSetDefaultAddress()

  const [picked, setPicked] = useState<number | null>(null)

  const addresses = savedAddresses.data?.addresses ?? []

  const selected =
    picked ??
    initialSelection(addresses, {
      addedId: addedAddressIdFrom(location.state),
      defaultId: connection?.defaultAddress?.id,
    })

  const next = afterAddressPicked(returnTo)
  const addFlow: AddFlowState = { back: addressPickerPath(returnTo), returnTo }

  return (
    <section aria-labelledby="address-picker-title" className="flex flex-1 flex-col">
      <p className="surface mx-auto inline-flex h-10 items-center gap-2 rounded-full pr-4 pl-3 text-group-label">
        <CheckCircleIcon aria-hidden="true" weight="fill" className="size-5 text-primary" />
        Chowdeck connected
      </p>
      <h1 id="address-picker-title" className="mt-6 text-title">
        Where should food go?
      </h1>
      <p className="mt-2 text-reading text-muted-foreground">These are the addresses saved on your Chowdeck account.</p>
      <div className="mt-6 flex flex-col gap-3">
        <SavedAddressOptions
          query={savedAddresses}
          reconnectTo={returnTo}
          placeholders={2}
          value={selected}
          onChange={setPicked}
          disabled={saving}
        />
        {saveError ? <AddressesError error={saveError} reconnectTo={returnTo} /> : null}
      </div>
      <div className="mt-4">
        <Button type="button" onClick={() => navigate(PATHS.addAddress, { state: addFlow })}>
          <PlusIcon data-icon="inline-start" aria-hidden="true" />
          Add an address
        </Button>
      </div>
      <div className="mt-auto pt-8">
        <Button
          type="button"
          variant="primary"
          className="w-full"
          disabled={selected === null}
          loading={saving}
          onClick={() => {
            if (selected === null) return

            saveDefault(selected, {
              onSuccess: () => {
                const state = exitState(returnTo)
                forgetChatPrefill()
                void navigate(next.to, { state })
              },
            })
          }}
        >
          {next.label}
        </Button>
      </div>
    </section>
  )
}
