import { PageHeader } from '@/components/app-frame/page-header'

// No orders yet: Chowder doesn't place any in this phase.
export function OrdersPage() {
  return (
    <>
      <PageHeader title="Orders" />
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-8 text-center">
        <h2 className="text-reading-strong">No orders yet</h2>
        <p className="text-caption text-muted-foreground">Orders Chowder places for you show up here.</p>
      </div>
    </>
  )
}
