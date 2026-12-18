import { useParams } from 'react-router'
import { PageHeader } from '@/components/app-frame/page-header'
import { OrderDetailView } from '@/features/orders/components/order-detail-view'
import { PATHS } from '@/lib/auth/auth.constants'

export function OrderDetailPage() {
  const { id = '' } = useParams()

  return (
    <>
      <PageHeader title="Order details" back={PATHS.orders} />
      <div className="flex flex-1 flex-col px-4 pt-6 pb-6">
        <OrderDetailView key={id} id={id} />
      </div>
    </>
  )
}
