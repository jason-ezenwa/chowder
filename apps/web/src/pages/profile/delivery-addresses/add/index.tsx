import { useLocation } from 'react-router'
import { AuthShell } from '@/components/auth-card/auth-shell'
import { AddressSearch } from '@/features/chowdeck/addresses/components/address-search'
import { addFlowStateFrom } from '@/features/chowdeck/addresses/addresses.utils'
import { PATHS } from '@/lib/auth/auth.constants'

// Adding an address starts here, from the picker or Delivery addresses, and goes back there once saved.
export function AddAddressPage() {
  const addFlow = addFlowStateFrom(useLocation().state, PATHS.deliveryAddresses)

  return (
    <AuthShell back={addFlow.back} barTitle="Add an address">
      <AddressSearch addFlow={addFlow} />
    </AuthShell>
  )
}
