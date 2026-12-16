import type { ProfileResponse } from '@chowder/contracts'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { connection, HOME_ADDRESS, serveConnection } from '@/features/chowdeck/tests/__integration__/chowdeck-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs, TEST_PROFILE } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

// Accepts each PATCH, records its body and answers with the profile it makes.
function recordPatches() {
  const bodies: unknown[] = []
  let profile: ProfileResponse = TEST_PROFILE

  server.use(
    http.patch(apiUrl('/api/profiles/me'), async ({ request }) => {
      const body = (await request.json()) as Partial<ProfileResponse>
      bodies.push(body)

      profile = { ...profile, ...body }
      return HttpResponse.json(profile)
    }),
  )

  return bodies
}

describe('Profile (integration)', () => {
  it('sends a user without a profile to onboarding', async () => {
    signInAs({ profile: false })

    const router = renderRoute('/profile')

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/onboarding'))
  })

  it('shows the name, the email and the tastes in one line', async () => {
    signInAs()
    renderRoute('/profile')

    expect(await screen.findByText('Ada Obi')).toBeInTheDocument()
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()

    const preferences = await screen.findByRole('link', { name: /Preferences/ })
    expect(preferences).toHaveAttribute('href', '/profile/preferences')
    expect(within(preferences).getByText('Halal · no pork · ₦5k')).toBeInTheDocument()
  })

  it.each([
    ['connected', 'Chowdeck · Connected'],
    ['reconnect-required', 'Chowdeck · Reconnect'],
    ['not-connected', 'Chowdeck · Not connected'],
  ] as const)('shows Chowdeck as %s on the Connected apps row', async (status, description) => {
    signInAs()
    serveConnection(connection(status))
    renderRoute('/profile')

    const apps = await screen.findByRole('link', { name: /Connected apps/ })
    expect(apps).toHaveAttribute('href', '/profile/connected-apps')
    expect(await within(apps).findByText(description)).toBeInTheDocument()
  })

  it('shows the default delivery address', async () => {
    signInAs()
    serveConnection(connection('connected', { id: HOME_ADDRESS.id, label: 'Home' }))
    renderRoute('/profile')

    const addresses = await screen.findByRole('link', { name: /Delivery addresses/ })
    expect(addresses).toHaveAttribute('href', '/profile/delivery-addresses')
    expect(await within(addresses).findByText('Home')).toBeInTheDocument()
  })

  it('hints at connecting Chowdeck when there is no delivery address', async () => {
    signInAs()
    renderRoute('/profile')

    const addresses = await screen.findByRole('link', { name: /Delivery addresses/ })
    expect(await within(addresses).findByText('Connect Chowdeck to add one')).toBeInTheDocument()
  })

  it('saves a changed taste with only that field, and the profile shows it', async () => {
    signInAs()
    const patches = recordPatches()
    renderRoute('/profile')

    await userEvent.click(await screen.findByRole('link', { name: /Preferences/ }))
    expect(await screen.findByRole('heading', { name: 'Preferences', level: 1 })).toBeInTheDocument()

    const okra = screen.getByRole('button', { name: 'Okra' })
    await userEvent.click(okra)

    expect(okra).toHaveAttribute('aria-pressed', 'true')
    await vi.waitFor(() => expect(patches).toEqual([{ leaveOut: ['pork', 'okra'] }]))

    await userEvent.click(screen.getByRole('link', { name: 'Back' }))

    const preferences = await screen.findByRole('link', { name: /Preferences/ })
    expect(within(preferences).getByText('Halal · no pork or okra · ₦5k')).toBeInTheDocument()
  })

  it('puts a taste back and says so when the save fails', async () => {
    signInAs()
    server.use(
      http.patch(apiUrl('/api/profiles/me'), async () => {
        await delay(20)
        return HttpResponse.json({ message: 'Server error', statusCode: 500 }, { status: 500 })
      }),
    )

    renderRoute('/profile/preferences')

    const okra = await screen.findByRole('button', { name: 'Okra' })
    await userEvent.click(okra)

    expect(await screen.findByText("We couldn't save that change. Try again.")).toBeInTheDocument()
    expect(okra).toHaveAttribute('aria-pressed', 'false')
  })

  it('signs out and returns to sign-in', async () => {
    signInAs()

    server.use(
      http.post(apiUrl('/api/auth/sign-out'), () => {
        server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.json(null)))
        return HttpResponse.json({ success: true })
      }),
    )

    const router = renderRoute('/profile')

    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'))
  })
})
