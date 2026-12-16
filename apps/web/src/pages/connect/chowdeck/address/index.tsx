import { useSearchParams } from 'react-router'
import { AuthShell } from '@/components/auth-card/auth-shell'
import { AddressPicker } from '@/features/chowdeck/addresses/components/address-picker'
import { exitPath, returnPathFrom } from '@/features/chowdeck/chowdeck.utils'

export function ChowdeckAddressPage() {
  const [searchParams] = useSearchParams()
  const returnTo = returnPathFrom(searchParams.get('returnTo'))

  return (
    <AuthShell back={exitPath(returnTo)}>
      <AddressPicker returnTo={returnTo} />
    </AuthShell>
  )
}
