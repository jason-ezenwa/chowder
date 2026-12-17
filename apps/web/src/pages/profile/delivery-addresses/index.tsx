import { PageHeader } from '@/components/app-frame/page-header'
import { DeliveryAddresses } from '@/features/chowdeck/addresses/components/delivery-addresses'
import { PATHS } from '@/lib/auth/auth.constants'

export function DeliveryAddressesPage() {
  return (
    <>
      <PageHeader title="Delivery addresses" back={PATHS.profile} />
      <div className="px-4 pt-6">
        <DeliveryAddresses />
      </div>
    </>
  )
}
