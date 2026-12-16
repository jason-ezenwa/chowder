import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import {
  captureExternalRedirects,
  chowdeckError,
  connection,
  HOME_ADDRESS,
  serveConnection,
  serveSavedAddresses,
} from './chowdeck-fixtures'

// Records what the callback page posts, answering with the page the flow started from.
function recordCallbacks(returnTo: string) {
  const bodies: unknown[] = []

  server.use(
    http.post(apiUrl('/api/chowdeck/callback'), async ({ request }) => {
      bodies.push(await request.json())
      serveConnection(connection('connected'))
      return HttpResponse.json({ returnTo })
    }),
  )

  return bodies
}

// Starts the flow on the Connect screen, then comes back from Chowdeck at `callback`, as the browser would.
async function returnFromChowdeck(connectPath: string, callback: string) {
  const user = userEvent.setup()
  const redirects = captureExternalRedirects()

  server.use(
    http.post(apiUrl('/api/chowdeck/connect'), () => HttpResponse.json({ authorizationUrl: 'https://chowdeck.test/authorize' })),
  )

  signInAs()
  const router = renderRoute(connectPath)

  await user.click(await screen.findByRole('button', { name: 'Continue to Chowdeck' }))
  await vi.waitFor(() => expect(redirects).toHaveLength(1))
  await router.navigate(callback)

  return router
}

describe('Chowdeck callback (integration)', () => {
  it('finishes the sign-in and asks where food should go', async () => {
    signInAs()
    serveSavedAddresses([HOME_ADDRESS])
    const callbacks = recordCallbacks('/profile/connected-apps')

    const router = renderRoute('/connect/chowdeck/callback?code=the-code&state=the-state')

    expect(await screen.findByRole('heading', { name: 'Where should food go?' })).toBeInTheDocument()
    expect(callbacks).toEqual([{ code: 'the-code', state: 'the-state' }])
    expect(router.state.location.pathname).toBe('/connect/chowdeck/address')
    expect(router.state.location.search).toBe('?returnTo=%2Fprofile%2Fconnected-apps')
  })

  it('passes on the issuer Chowdeck names in its redirect', async () => {
    signInAs()
    serveSavedAddresses([HOME_ADDRESS])
    const callbacks = recordCallbacks('/chat')

    renderRoute('/connect/chowdeck/callback?code=the-code&state=the-state&iss=https%3A%2F%2Fauth.chowdeck.test')

    expect(await screen.findByRole('heading', { name: 'Where should food go?' })).toBeInTheDocument()
    expect(callbacks).toEqual([{ code: 'the-code', state: 'the-state', iss: 'https://auth.chowdeck.test' }])
  })

  it('says the sign-in was cancelled and offers to try again from where it started', async () => {
    const user = userEvent.setup()
    const callbacks = recordCallbacks('/profile/connected-apps')

    const router = await returnFromChowdeck(
      '/connect/chowdeck?returnTo=/profile/connected-apps',
      '/connect/chowdeck/callback?error=access_denied',
    )

    expect(await screen.findByRole('heading', { name: "Chowdeck isn't connected" })).toBeInTheDocument()
    expect(callbacks).toEqual([])

    await user.click(screen.getByRole('link', { name: 'Try again' }))

    expect(await screen.findByRole('heading', { name: 'Connect Chowdeck' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?returnTo=%2Fprofile%2Fconnected-apps')
  })

  it('says Chowdeck could not finish signing in when it refuses the code', async () => {
    const user = userEvent.setup()
    server.use(http.post(apiUrl('/api/chowdeck/callback'), () => chowdeckError('chowdeck-request-failed', 422)))
    const router = await returnFromChowdeck('/onboarding/connect', '/connect/chowdeck/callback?code=bad&state=the-state')

    expect(await screen.findByRole('heading', { name: "Chowdeck couldn't finish signing you in" })).toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Try again' }))

    expect(await screen.findByText('Step 3 of 3')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding/connect')
  })

  it('goes on to the chat with "Not now" when onboarding', async () => {
    const user = userEvent.setup()
    const router = await returnFromChowdeck('/onboarding/connect', '/connect/chowdeck/callback?error=access_denied')

    await user.click(await screen.findByRole('link', { name: 'Not now' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/chat'))
  })
})
