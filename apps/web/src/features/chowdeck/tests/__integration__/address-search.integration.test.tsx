import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, onTestFinished } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { chowdeckError, connection, RESOLVED_ADDRESS, serveConnection } from './chowdeck-fixtures'

// Answers searches with two suggestions and records each search and resolve.
function recordSearches() {
  const searches: URLSearchParams[] = []
  const resolves: unknown[] = []

  server.use(
    http.get(apiUrl('/api/chowdeck/addresses/search'), ({ request }) => {
      searches.push(new URL(request.url).searchParams)

      return HttpResponse.json({
        suggestions: [
          { placeId: 'place-1', description: '12 Admiralty Way, Lekki Phase 1, Lagos' },
          { placeId: 'place-2', description: 'Admiralty Way Mall, Lekki Phase 1, Lagos' },
        ],
      })
    }),
    http.post(apiUrl('/api/chowdeck/addresses/resolve'), async ({ request }) => {
      resolves.push(await request.json())
      return HttpResponse.json({ address: RESOLVED_ADDRESS })
    }),
  )

  return { searches, resolves }
}

// jsdom has no geolocation, so the browser's answer is stood in for.
function grantLocation(latitude: number, longitude: number) {
  const geolocation: Pick<Geolocation, 'getCurrentPosition'> = {
    getCurrentPosition: (success) => success({ coords: { latitude, longitude } } as GeolocationPosition),
  }

  Object.defineProperty(navigator, 'geolocation', { value: geolocation, configurable: true })

  onTestFinished(() => {
    Reflect.deleteProperty(navigator, 'geolocation')
  })
}

async function openSearch() {
  signInAs()
  serveConnection(connection('connected'))
  const router = renderRoute('/profile/delivery-addresses/add', { back: '/profile/delivery-addresses' })
  const search = await screen.findByRole('searchbox', { name: 'Search for an address' })
  return { router, search }
}

describe('Address search (integration)', () => {
  it('searches as the user types and resolves the pick with the same session token', async () => {
    const user = userEvent.setup()
    const { searches, resolves } = recordSearches()
    const { router, search } = await openSearch()

    await user.type(search, '12 Admiralty')
    await user.click(await screen.findByRole('button', { name: /12 Admiralty Way/ }))

    expect(await screen.findByRole('button', { name: 'Save address' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile/delivery-addresses/add/confirm')
    expect(searches.at(-1)?.get('q')).toBe('12 Admiralty')
    const sessionToken = searches.at(-1)?.get('sessionToken')
    expect(sessionToken).toBeTruthy()
    expect(resolves).toEqual([{ placeId: 'place-1', sessionToken }])
  })

  it('keeps the last results on screen while the next search loads', async () => {
    const user = userEvent.setup()
    const asked: string[] = []
    let releaseSecond = () => {}
    const secondReady = new Promise<void>((resolve) => {
      releaseSecond = resolve
    })

    server.use(
      http.get(apiUrl('/api/chowdeck/addresses/search'), async ({ request }) => {
        const q = new URL(request.url).searchParams.get('q') ?? ''
        asked.push(q)
        if (q.includes('Mall')) await secondReady
        return HttpResponse.json({ suggestions: [{ placeId: q, description: `${q}, Lekki Phase 1, Lagos` }] })
      }),
    )
    const { search } = await openSearch()

    await user.type(search, 'Admiralty')
    expect(await screen.findByRole('button', { name: /^Admiralty, Lekki/ })).toBeInTheDocument()

    await user.type(search, ' Mall')
    await waitFor(() => expect(asked).toContain('Admiralty Mall'))
    expect(screen.getByRole('button', { name: /^Admiralty, Lekki/ })).toBeInTheDocument()

    releaseSecond()
    expect(await screen.findByRole('button', { name: /^Admiralty Mall, Lekki/ })).toBeInTheDocument()
  })

  it('resolves the current location', async () => {
    const user = userEvent.setup()
    const { resolves } = recordSearches()
    grantLocation(6.45, 3.47)
    await openSearch()

    await user.click(screen.getByRole('button', { name: 'Use my current location' }))

    expect(await screen.findByRole('button', { name: 'Save address' })).toBeInTheDocument()
    expect(resolves).toEqual([{ latitude: 6.45, longitude: 3.47 }])
  })

  it('says so when Chowdeck is not responding', async () => {
    const user = userEvent.setup()
    server.use(http.get(apiUrl('/api/chowdeck/addresses/search'), () => chowdeckError('chowdeck-unavailable', 503)))
    const { search } = await openSearch()

    await user.type(search, '12 Admiralty')

    expect(await screen.findByText("Chowdeck isn't responding. Try again.")).toBeInTheDocument()
  })

  it('says so when Chowdeck cannot resolve the address', async () => {
    const user = userEvent.setup()
    recordSearches()
    server.use(http.post(apiUrl('/api/chowdeck/addresses/resolve'), () => chowdeckError('chowdeck-request-failed', 422)))
    const { search } = await openSearch()

    await user.type(search, '12 Admiralty')
    await user.click(await screen.findByRole('button', { name: /12 Admiralty Way/ }))

    expect(await screen.findByText("Chowdeck couldn't do that. Check the address and try again.")).toBeInTheDocument()
  })

  it('sends the user to connect again when Chowdeck signed them out', async () => {
    const user = userEvent.setup()

    server.use(
      http.get(apiUrl('/api/chowdeck/addresses/search'), () => chowdeckError('chowdeck-reconnect-required', 409)),
    )

    const { router, search } = await openSearch()

    await user.type(search, '12 Admiralty')

    expect(await screen.findByRole('heading', { name: 'Connect Chowdeck' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?returnTo=%2Fprofile%2Fdelivery-addresses')
  })

  it('goes back to where the add flow started', async () => {
    await openSearch()

    expect(screen.getByText('Saved to your Chowdeck account, so it works there too.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/profile/delivery-addresses')
  })
})
