import { PageHeader } from '@/components/app-frame/page-header'
import { OrdersView } from '@/features/orders/components/orders-view'

export function OrdersPage() {
  return (
    <>
      <PageHeader title="Orders" />
      <div className="flex flex-1 flex-col px-4 pt-6 pb-6">
        <OrdersView />
      </div>
    </>
  )
}
