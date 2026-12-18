import { ON_THE_WAY_STEP, type OrderSummary } from '@chowder/contracts'
import { MopedIcon } from '@phosphor-icons/react/dist/csr/Moped'
import { Link } from 'react-router'
import { IconTile } from '@/components/ui/icon-tile'
import { orderPath } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import { arrivalTime } from '../orders.utils'
import { OrderProgress } from './order-progress'

// The order still on its way, leading the Orders tab.
export function LiveOrder({ order }: { order: OrderSummary }) {
  const onTheWay = order.step === ON_THE_WAY_STEP

  return (
    <section aria-labelledby="live-order" className="flex flex-col items-center text-center">
      <h1 id="live-order" className="text-doc-title">
        <Link to={orderPath(order.id)}>{order.restaurant.name}</Link>
      </h1>
      <p className="mt-1 text-reading text-muted-foreground">{order.summary}</p>
      {order.eta ? (
        <p className="mt-4 text-display-xl tabular-nums" aria-label={`Arriving about ${arrivalTime(order.eta)}`}>
          {arrivalTime(order.eta)}
        </p>
      ) : null}
      {/* While the rider is on the way, the pill leads with the orange bike. */}
      <p className={cn('mt-4 flex items-center gap-2.5 rounded-full border bg-card py-2 pr-4 text-button', onTheWay ? 'pl-1.5' : 'pl-4')}>
        {onTheWay ? (
          <IconTile tone="orange" size="sm">
            <MopedIcon />
          </IconTile>
        ) : null}
        {order.status}
      </p>
      <div className="mt-6 w-full px-2">
        <OrderProgress step={order.step} />
      </div>
    </section>
  )
}
