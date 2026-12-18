import { ORDER_LIMITS, type ChoosePaymentRequest, type OrderDetailResponse, type OrdersResponse, type QuoteResponse } from '@chowder/contracts'
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api/api-fetch'
import { ORDERS_QUERY_KEYS } from './orders.constants'

// Opening the tab refreshes unfinished orders on the server, so it's fetched each time. Older pages load on asking.
export const ordersQueryOptions = infiniteQueryOptions({
  queryKey: ORDERS_QUERY_KEYS.list,
  queryFn: ({ pageParam }) => apiFetch<OrdersResponse>(pageParam ? `/api/orders?cursor=${encodeURIComponent(pageParam)}` : '/api/orders'),
  initialPageParam: null as string | null,
  getNextPageParam: (page) => page.nextCursor,
})

// Asks again every 2 minutes while the order is still being tracked.
export const orderQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ORDERS_QUERY_KEYS.detail(id),
    queryFn: () => apiFetch<OrderDetailResponse>(`/api/orders/${id}`),
    refetchInterval: (query) => (query.state.data?.live ? ORDER_LIMITS.detailPollMs : false),
  })

export const quoteQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ORDERS_QUERY_KEYS.quote(id),
    queryFn: () => apiFetch<QuoteResponse>(`/api/orders/quotes/${id}`),
  })

export function choosePayment(id: string, body: ChoosePaymentRequest): Promise<QuoteResponse> {
  return apiFetch<QuoteResponse>(`/api/orders/quotes/${id}/payment`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export function refreshQuote(id: string): Promise<QuoteResponse> {
  return apiFetch<QuoteResponse>(`/api/orders/quotes/${id}/refresh`, { method: 'POST' })
}
