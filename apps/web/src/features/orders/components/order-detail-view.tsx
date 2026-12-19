import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Alert, AlertAction, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { List, ListRow, ListRowContent, ListRowDescription, ListRowTitle, ListSkeleton } from '@/components/ui/list'
import { Skeleton } from '@/components/ui/skeleton'
import { PATHS } from '@/lib/auth/auth.constants'
import { formatKobo } from '@/lib/format-kobo'
import { orderQueryOptions } from '../orders-api'
import { CHOWDECK_HELP_LINE, ORDER_FAILED_MESSAGE } from '../orders.constants'
import { arrivalTime, isDelivered, placedLabel, reorderState } from '../orders.utils'
import { MoneyRows, MoneyRowsSkeleton } from './money-rows'
import { OrderTimeline } from './order-timeline'

// One order: what was in it, where it went, how it was paid, and its steps while unfinished or once delivered.
export function OrderDetailView({ id }: { id: string }) {
  const { data: order, error, refetch } = useQuery(orderQueryOptions(id))
  const [now] = useState(() => new Date())

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{ORDER_FAILED_MESSAGE}</AlertDescription>
        <AlertAction>
          <Button type="button" size="sm" variant="ghost" onClick={() => void refetch()}>
            Retry
          </Button>
        </AlertAction>
      </Alert>
    )
  }

  if (!order) {
    return (
      <div role="status" aria-label="Loading order" className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 px-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <Card className="gap-3 px-6 py-5">
          <MoneyRowsSkeleton />
          <div className="border-t" />
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-8 w-24" />
          </div>
        </Card>
        <ListSkeleton rows={3} lines={1} />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="px-2">
        <h2 className="text-headline">{order.restaurant.name}</h2>
        <p className="mt-1 text-reading text-muted-foreground">
          {order.finished
            ? `${order.status} · ${placedLabel(order.placedAt, now)}`
            : order.eta
              ? `${order.status} · arriving about ${arrivalTime(order.eta)}`
              : order.status}
        </p>
      </div>

      {order.live || isDelivered(order) ? (
        <OrderTimeline step={order.step} restaurant={order.restaurant.name} />
      ) : null}

      <Card className="px-6 py-5">
        <MoneyRows lines={order.lines} fees={order.fees} />
        <div className="border-t" />
        <div className="flex items-baseline justify-between">
          <span className="text-reading-strong">Total</span>
          <span className="text-headline tabular-nums">{formatKobo(order.total)}</span>
        </div>
      </Card>

      <List role="list" className="surface rounded-2xl px-5">
        <ListRow role="listitem">
          <ListRowContent>
            <ListRowTitle>{order.finished ? `Delivered to ${order.address.label}` : `Going to ${order.address.label}`}</ListRowTitle>
          </ListRowContent>
        </ListRow>
        <ListRow role="listitem">
          <ListRowContent>
            <ListRowTitle>{`Paid with ${order.payment.label}`}</ListRowTitle>
            <ListRowDescription>Managed in Chowdeck</ListRowDescription>
          </ListRowContent>
        </ListRow>
        <ListRow role="listitem">
          <ListRowContent>
            <ListRowTitle>Placed through Chowdeck</ListRowTitle>
            <ListRowDescription className="tabular-nums">{`Order ${order.chowdeckOrderId}`}</ListRowDescription>
          </ListRowContent>
        </ListRow>
      </List>

      <div className="mt-auto flex flex-col items-center gap-3 pb-4">
        <Button asChild variant="primary" className="w-full">
          <Link to={PATHS.home} state={reorderState(order)}>
            Reorder
          </Link>
        </Button>
        <p className="text-caption text-muted-foreground">{CHOWDECK_HELP_LINE}</p>
      </div>
    </div>
  )
}
