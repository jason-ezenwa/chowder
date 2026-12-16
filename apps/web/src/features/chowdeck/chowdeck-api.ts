import type {
  AddressSearchResponse,
  ChowdeckCallbackRequest,
  ChowdeckCallbackResponse,
  ChowdeckConnectionResponse,
  ChowdeckReturnPath,
  ConnectChowdeckResponse,
  ResolveAddressRequest,
  ResolveAddressResponse,
  SaveAddressRequest,
  SaveAddressResponse,
  SavedAddressesResponse,
} from '@chowder/contracts'
import { keepPreviousData, queryOptions } from '@tanstack/react-query'
import { apiFetch } from '@/lib/api/api-fetch'
import { CHOWDECK_QUERY_KEYS, SAVED_ADDRESSES_STALE_TIME_MS } from './chowdeck.constants'

// From the database alone, so it's cheap to ask for on every screen that shows it.
export const connectionQueryOptions = queryOptions({
  queryKey: CHOWDECK_QUERY_KEYS.connection,
  queryFn: () => apiFetch<ChowdeckConnectionResponse>('/api/chowdeck/connection'),
})

// Chowdeck calls aren't retried: the server has already waited on Chowdeck, and the user can try again.
export const addressesQueryOptions = queryOptions({
  queryKey: CHOWDECK_QUERY_KEYS.addresses,
  queryFn: () => apiFetch<SavedAddressesResponse>('/api/chowdeck/addresses'),
  staleTime: SAVED_ADDRESSES_STALE_TIME_MS,
  retry: false,
})

export function addressSearchQueryOptions(q: string, sessionToken: string) {
  return queryOptions({
    queryKey: CHOWDECK_QUERY_KEYS.search(q, sessionToken),
    queryFn: () =>
      apiFetch<AddressSearchResponse>(`/api/chowdeck/addresses/search?${new URLSearchParams({ q, sessionToken }).toString()}`),
    enabled: q.length > 0,
    // The last results stay up while the next search loads, so the list doesn't blank between keystrokes.
    placeholderData: q.length > 0 ? keepPreviousData : undefined,
    staleTime: Infinity,
    retry: false,
  })
}

export function startConnect(returnTo: ChowdeckReturnPath): Promise<ConnectChowdeckResponse> {
  return apiFetch<ConnectChowdeckResponse>('/api/chowdeck/connect', { method: 'POST', body: JSON.stringify({ returnTo }) })
}

export function finishConnect(request: ChowdeckCallbackRequest): Promise<ChowdeckCallbackResponse> {
  return apiFetch<ChowdeckCallbackResponse>('/api/chowdeck/callback', { method: 'POST', body: JSON.stringify(request) })
}

export function setDefaultAddress(defaultAddressId: number): Promise<ChowdeckConnectionResponse> {
  return apiFetch<ChowdeckConnectionResponse>('/api/chowdeck/connection', {
    method: 'PATCH',
    body: JSON.stringify({ defaultAddressId }),
  })
}

export function disconnect(): Promise<void> {
  return apiFetch<void>('/api/chowdeck/connection', { method: 'DELETE' })
}

export function resolveAddress(request: ResolveAddressRequest): Promise<ResolveAddressResponse> {
  return apiFetch<ResolveAddressResponse>('/api/chowdeck/addresses/resolve', { method: 'POST', body: JSON.stringify(request) })
}

export function saveAddress(request: SaveAddressRequest): Promise<SaveAddressResponse> {
  return apiFetch<SaveAddressResponse>('/api/chowdeck/addresses', { method: 'POST', body: JSON.stringify(request) })
}
