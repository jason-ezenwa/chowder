import type { PaymentOption } from '@chowder/contracts'
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple'
import { StorefrontIcon } from '@phosphor-icons/react/dist/csr/Storefront'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { toast } from 'sonner'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { IconTile } from '@/components/ui/icon-tile'
import { Skeleton } from '@/components/ui/skeleton'
import { PATHS } from '@/lib/auth/auth.constants'
import { formatKobo } from '@/lib/format-kobo'
import { choosePayment, quoteQueryOptions, refreshQuote } from '../orders-api'
import {
  CHANGE_ORDER_STATE,
  NO_PAYMENT_LINE,
  ORDERS_QUERY_KEYS,
  PAYMENT_FAILED_MESSAGE,
  QUOTE_FAILED_MESSAGE,
  REFRESH_FAILED_MESSAGE,
} from '../orders.constants'
import type { OrderConfirmationCardProps } from '../orders.types'
import { isExpired, paymentKey, paymentRefusalLine } from '../orders.utils'
import { MoneyRows, MoneyRowsSkeleton } from './money-rows'
import { PaymentIcon, PaymentSheet } from './payment-sheet'

// True once `expiresAt` has passed, flipping by itself at that moment.
function useExpired(expiresAt: string | undefined): boolean {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!expiresAt) return
    const wait = new Date(expiresAt).getTime() - Date.now()
    if (wait <= 0) return
    const timer = setTimeout(() => setNow(Date.now()), wait)
    return () => clearTimeout(timer)
  }, [expiresAt])

  return expiresAt ? isExpired(expiresAt, now) : false
}

// The quote the agent asked the user to confirm. Confirm answers the agent's pending call, which places the
// order on the server; nothing else here orders. Payment and refresh prepare the quote again.
export function OrderConfirmationCard({ quoteId, approvalId, onConfirm }: OrderConfirmationCardProps) {
  const queryClient = useQueryClient()
  const { data: quote, error } = useQuery(quoteQueryOptions(quoteId))
  const expired = useExpired(quote?.expiresAt)
  const [choosing, setChoosing] = useState(false)

  const update = useMutation({
    mutationFn: (change: { kind: 'payment'; option: PaymentOption } | { kind: 'refresh' }) =>
      change.kind === 'refresh'
        ? refreshQuote(quoteId)
        : choosePayment(quoteId, { method: change.option.method, paymentMethodId: change.option.id }),
    onSuccess: (updated) => queryClient.setQueryData(ORDERS_QUERY_KEYS.quote(quoteId), updated),
    onError: (error, change) => {
      // A refused payment is said on the card, which then offers only what can still pay.
      if (paymentRefusalLine(error)) return void queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEYS.quote(quoteId) })
      toast.error(change.kind === 'refresh' ? REFRESH_FAILED_MESSAGE : PAYMENT_FAILED_MESSAGE)
    },
  })
  const refusal = paymentRefusalLine(update.error)

  if (error) return <p className="text-caption text-muted-foreground">{QUOTE_FAILED_MESSAGE}</p>
  if (!quote) {
    return (
      <Card size="lg" role="status" aria-label="Loading order quote" className="gap-0 px-6 pt-5 pb-6 md:max-w-110">
        <div className="flex items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-icon-tile" />
          <Skeleton className="h-6 w-40" />
        </div>
        <div className="mt-4">
          <MoneyRowsSkeleton />
        </div>
        <div className="my-3 border-t" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="mt-4 border-t" />
        <div className="flex min-h-12 items-center gap-3 pt-2">
          <Skeleton className="size-5 rounded-md" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="mt-2 h-control-lg w-full rounded-full" />
      </Card>
    )
  }

  const choices = quote.paymentOptions.filter((option) => option.eligible)
  const others = choices.filter((option) => paymentKey(option) !== paymentKey(quote.payment))
  const busy = update.isPending

  return (
    <Card size="lg" role="region" aria-label="Order quote" className="gap-0 px-6 pt-5 pb-6 md:max-w-110">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <IconTile tone="violet">
            <StorefrontIcon />
          </IconTile>
          <h2 className="truncate text-doc-title" title={quote.restaurant.name}>
            {quote.restaurant.name}
          </h2>
        </div>
        <Button asChild variant="ghost" size="sm" className="-mr-3 shrink-0">
          <Link to={PATHS.home} state={CHANGE_ORDER_STATE}>
            <PencilSimpleIcon aria-hidden="true" />
            Change
          </Link>
        </Button>
      </div>

      <div className="mt-1">
        <MoneyRows lines={quote.lines} fees={quote.fees} />
      </div>
      <div className="my-3 border-t" />
      <div className="flex items-baseline justify-between gap-4">
        <span className="text-reading-strong">Total</span>
        <span className="text-headline tabular-nums">{formatKobo(quote.total)}</span>
      </div>

      <div className="mt-4 border-t" />
      <div role="group" aria-label="Payment" className="flex min-h-12 items-center gap-3 pt-2">
        <span aria-hidden="true" className="text-icon [&_svg]:size-5">
          <PaymentIcon method={quote.payment.method} />
        </span>
        <span className="min-w-0 flex-1 text-reading">{quote.payment.label}</span>
        {others.length > 0 ? (
          <Button variant="ghost" size="sm" className="-mr-3" disabled={busy || expired} aria-label="Change payment" onClick={() => setChoosing(true)}>
            Change
          </Button>
        ) : null}
      </div>
      <PaymentSheet
        open={choosing}
        onOpenChange={setChoosing}
        options={choices}
        current={quote.payment}
        onPick={(option) => update.mutate({ kind: 'payment', option })}
      />
      {others.length === 0 ? <p className="mt-2 text-caption text-muted-foreground">{NO_PAYMENT_LINE}</p> : null}
      {refusal ? (
        <Alert variant="destructive" className="mt-3">
          <AlertDescription>{refusal}</AlertDescription>
        </Alert>
      ) : null}

      <div className="mt-2">
        {expired ? (
          <div className="flex flex-col gap-2">
            <p className="text-reading text-muted-foreground">This quote expired</p>
            <Button variant="primary" className="w-full" disabled={busy} onClick={() => update.mutate({ kind: 'refresh' })}>
              Get a new quote
            </Button>
          </div>
        ) : (
          <Button variant="primary" className="w-full" disabled={busy || quote.status !== 'open'} onClick={() => onConfirm(approvalId)}>
            Confirm order
          </Button>
        )}
      </div>
    </Card>
  )
}
