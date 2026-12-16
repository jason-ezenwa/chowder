import { Navigate, useLocation } from 'react-router'
import { AuthShell } from '@/components/auth-card/auth-shell'
import { AddressConfirm } from '@/features/chowdeck/addresses/components/address-confirm'
import type { AddFlowState } from '@/features/chowdeck/addresses/addresses.types'
import { confirmStateFrom } from '@/features/chowdeck/addresses/addresses.utils'
import { PATHS } from '@/lib/auth/auth.constants'

// Fed by the search through router state; without it there's nothing to confirm, so search again.
export function ConfirmAddressPage() {
  const confirm = confirmStateFrom(useLocation().state, PATHS.deliveryAddresses)
  if (!confirm) return <Navigate to={PATHS.addAddress} replace />

  const addFlow: AddFlowState = { back: confirm.back, returnTo: confirm.returnTo, setAsDefault: confirm.setAsDefault }

  return (
    <AuthShell back={PATHS.addAddress} backState={addFlow} barTitle="Confirm address">
      <AddressConfirm confirm={confirm} />
    </AuthShell>
  )
}
