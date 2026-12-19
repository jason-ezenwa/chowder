import type { OrderSummary } from '@chowder/contracts'
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { List, ListRow, ListRowDescription, ListRowTitle, ListSkeleton } from '@/components/ui/list'
import { Skeleton } from '@/components/ui/skeleton'
import { orderPath, PATHS } from '@/lib/auth/auth.constants'
import { formatKobo } from '@/lib/format-kobo'
import { ordersQueryOptions } from '../orders-api'
import { ORDERS_FAILED_MESSAGE } from '../orders.constants'
import { placedLabel, reorderState, splitLive } from '../orders.utils'
import { LiveOrder } from './live-order'

function PastOrderRow({ order, now }: { order: OrderSummary; now: Date }) {
  return (
    <ListRow role="listitem" className="gap-3">
      <Link to={orderPath(order.id)} className="flex min-w-0 flex-1 flex-col">
        <ListRowTitle>{order.restaurant.name}</ListRowTitle>
        <ListRowDescription>{order.summary}</ListRowDescription>
        <ListRowDescription className="tabular-nums">{`${formatKobo(order.total)} · ${placedLabel(order.placedAt, now)}`}</ListRowDescription>
      </Link>
      <Button asChild size="sm">
        <Link to={PATHS.home} state={reorderState(order)}>
          <ArrowCounterClockwiseIcon aria-hidden="true" />
          Reorder
        </Link>
      </Button>
    </ListRow>
  )
}

// The live order on top, then past orders. Opening the tab refreshes unfinished ones on the server.
export function OrdersView() {
  const { data, error, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery(ordersQueryOptions)
  const [now] = useState(() => new Date())

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{ORDERS_FAILED_MESSAGE}</AlertDescription>
        <AlertAction>
          <Button type="button" size="sm" variant="ghost" onClick={() => void refetch()}>
            Retry
          </Button>
        </AlertAction>
      </Alert>
    )
  }

  if (!data) {
    return (
      <div role="status" aria-label="Loading orders" className="flex flex-col gap-1">
        <Skeleton className="mx-2 my-1 h-4 w-24" />
        <ListSkeleton rows={4} lines={2} value="button" />
      </div>
    )
  }

  const orders = data.pages.flatMap((page) => page.orders)

  if (orders.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-8 text-center">
        <h2 className="text-reading-strong">No orders yet</h2>
        <p className="text-caption text-muted-foreground">Orders Chowder places for you show up here.</p>
      </div>
    )
  }

  const { live, past } = splitLive(orders)

  return (
    <div className="flex flex-col gap-10">
      {live ? <LiveOrder order={live} /> : null}
      {past.length > 0 ? (
        <section aria-labelledby="past-orders" className="flex flex-col gap-1">
          <h2 id="past-orders" className="px-2 text-group-label">
            Past orders
          </h2>
          <List role="list">
            {past.map((order) => (
              <PastOrderRow key={order.id} order={order} now={now} />
            ))}
          </List>
          {hasNextPage ? (
            <Button type="button" variant="ghost" className="self-center" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
              Show older orders
            </Button>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
