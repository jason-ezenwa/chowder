import type {
  ChowdeckConnectionResponse,
  ChowdeckConnectionStatus,
  ResolvedAddress,
  SavedAddress,
} from '@chowder/contracts'
import { http, HttpResponse } from 'msw'
import { onTestFinished, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { server } from '@/test/integration/server'

export const HOME_ADDRESS: SavedAddress = {
  id: 101,
  prettyName: '12 Admiralty Way',
  tag: 'home',
  street: 'Admiralty Way',
  houseNumber: '12',
  floor: null,
  city: 'Lekki Phase 1',
  state: 'Lagos',
  country: 'Nigeria',
}

export const WORK_ADDRESS: SavedAddress = {
  ...HOME_ADDRESS,
  id: 102,
  prettyName: '3 Alfred Rewane Road',
  tag: 'work',
  street: 'Alfred Rewane Road',
  houseNumber: '3',
  city: 'Ikoyi',
}

export const RESOLVED_ADDRESS: ResolvedAddress = {
  street: '12 Admiralty Way',
  prettyName: '12 Admiralty Way',
  city: 'Lekki Phase 1',
  state: 'Lagos',
  country: 'Nigeria',
  latitude: 6.4474,
  longitude: 3.4723,
}

export function connection(
  status: ChowdeckConnectionStatus,
  defaultAddress: ChowdeckConnectionResponse['defaultAddress'] = null,
): ChowdeckConnectionResponse {
  return { status, defaultAddress, connectedAt: status === 'not-connected' ? null : '2026-12-16T09:00:00.000Z' }
}

export function chowdeckError(code: string, status: number) {
  return HttpResponse.json({ statusCode: status, code, message: code }, { status })
}

export function serveConnection(response: ChowdeckConnectionResponse) {
  server.use(http.get(apiUrl('/api/chowdeck/connection'), () => HttpResponse.json(response)))
}

export function serveSavedAddresses(addresses: SavedAddress[]) {
  server.use(http.get(apiUrl('/api/chowdeck/addresses'), () => HttpResponse.json({ addresses })))
}

// Records each PATCH of the default address and answers as the server would.
export function recordDefaultChanges(addresses: SavedAddress[]) {
  const ids: number[] = []

  server.use(
    http.patch(apiUrl('/api/chowdeck/connection'), async ({ request }) => {
      const { defaultAddressId } = (await request.json()) as { defaultAddressId: number }
      ids.push(defaultAddressId)
      const label = addresses.find((address) => address.id === defaultAddressId)?.prettyName ?? 'Address'
      return HttpResponse.json(connection('connected', { id: defaultAddressId, label }))
    }),
  )

  return ids
}

// jsdom can't leave the page, so the sign-in redirect to Chowdeck is recorded instead.
export function captureExternalRedirects() {
  const urls: string[] = []
  const real = window.location

  const spy = vi.spyOn(window, 'location', 'get').mockReturnValue({
    ...real,
    href: real.href,
    origin: real.origin,
    assign: (url: string | URL) => {
      urls.push(String(url))
    },
  } as Location)

  onTestFinished(() => spy.mockRestore())
  return urls
}
