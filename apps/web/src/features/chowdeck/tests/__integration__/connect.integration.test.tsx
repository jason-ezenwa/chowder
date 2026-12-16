import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { captureExternalRedirects, chowdeckError } from './chowdeck-fixtures'

async function openConnect(path: string) {
  signInAs()
  const router = renderRoute(path)
  await screen.findByRole('heading', { name: 'Connect Chowdeck' })
  return router
}

describe('Connect screen (integration)', () => {
  it('starts sign-in on Chowdeck with the page to come back to', async () => {
    const user = userEvent.setup()
    const redirects = captureExternalRedirects()
    let body: unknown

    server.use(
      http.post(apiUrl('/api/chowdeck/connect'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ authorizationUrl: 'https://chowdeck.test/authorize' })
      }),
    )

    await openConnect('/connect/chowdeck?returnTo=/profile/connected-apps')

    await user.click(screen.getByRole('button', { name: 'Continue to Chowdeck' }))

    await vi.waitFor(() => expect(redirects).toEqual(['https://chowdeck.test/authorize']))
    expect(body).toEqual({ returnTo: '/profile/connected-apps' })
  })

  it('can start again when the browser restores the page after Back from Chowdeck', async () => {
    const user = userEvent.setup()
    const redirects = captureExternalRedirects()

    server.use(
      http.post(apiUrl('/api/chowdeck/connect'), () => HttpResponse.json({ authorizationUrl: 'https://chowdeck.test/authorize' })),
    )

    await openConnect('/connect/chowdeck?returnTo=/profile/connected-apps')
    const button = screen.getByRole('button', { name: 'Continue to Chowdeck' })

    await user.click(button)
    await vi.waitFor(() => expect(redirects).toHaveLength(1))
    expect(button).toBeDisabled()

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))

    await vi.waitFor(() => expect(button).toBeEnabled())
  })

  it('goes back to where it was opened from with "Not now"', async () => {
    const user = userEvent.setup()
    const router = await openConnect('/connect/chowdeck?returnTo=/profile/connected-apps')

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/profile/connected-apps')
    await user.click(screen.getByRole('button', { name: 'Not now' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/profile/connected-apps'))
  })

  it('goes back to the chat when the page to return to is not one it knows', async () => {
    const user = userEvent.setup()
    const router = await openConnect('/connect/chowdeck?returnTo=https://evil.example')

    await user.click(screen.getByRole('button', { name: 'Not now' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/chat'))
  })

  it('says so when Chowdeck is not responding', async () => {
    const user = userEvent.setup()
    const redirects = captureExternalRedirects()
    server.use(http.post(apiUrl('/api/chowdeck/connect'), () => chowdeckError('chowdeck-unavailable', 503)))
    await openConnect('/connect/chowdeck?returnTo=/chat')

    await user.click(screen.getByRole('button', { name: 'Continue to Chowdeck' }))

    expect(await screen.findByText("Chowdeck isn't responding. Try again.")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continue to Chowdeck' })).toBeEnabled()
    expect(redirects).toEqual([])
  })
})
