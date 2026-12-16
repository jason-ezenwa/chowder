import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { captureExternalRedirects } from '@/features/chowdeck/tests/__integration__/chowdeck-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs, TEST_PROFILE } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

const HOME_HEADING = 'What are you in the mood for?'
const CONNECT_HEADING = 'Connect Chowdeck'

// Records the profile the form saves, and how many times it tried.
function recordSaves() {
  const saves: { body?: unknown; count: number } = { count: 0 }

  server.use(
    http.post(apiUrl('/api/profiles'), async ({ request }) => {
      saves.count += 1
      saves.body = await request.json()

      const profile = { ...TEST_PROFILE, ...(saves.body as object) }
      server.use(http.get(apiUrl('/api/profiles/me'), () => HttpResponse.json(profile)))
      return HttpResponse.json(profile, { status: 201 })
    }),
  )

  return saves
}

async function openOnboarding() {
  signInAs({ profile: false })
  const router = renderRoute('/onboarding')
  await screen.findByRole('heading', { name: 'What should I know?' })
  return router
}

function chip(group: string, name: string) {
  return within(screen.getByRole('group', { name: group })).getByRole('button', { name })
}

describe('Onboarding (integration)', () => {
  it('sends a signed-in user without a profile from the chat to onboarding', async () => {
    signInAs({ profile: false })

    const router = renderRoute('/chat')

    expect(await screen.findByRole('heading', { name: 'What should I know?' })).toBeInTheDocument()
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('sends a user who has a profile home', async () => {
    signInAs()

    const router = renderRoute('/onboarding')

    expect(await screen.findByRole('heading', { name: HOME_HEADING })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/chat')
  })

  it('sends a signed-out visitor to sign-in', async () => {
    const router = renderRoute('/onboarding')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })

  it('starts with no restrictions, nothing left out and any spend', async () => {
    await openOnboarding()

    expect(chip('Diet', 'No restrictions')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Diet', 'Halal')).toHaveAttribute('aria-pressed', 'false')

    for (const button of within(screen.getByRole('group', { name: 'Leave out' })).getAllByRole('button')) {
      expect(button).toHaveAttribute('aria-pressed', 'false')
    }

    expect(screen.getByRole('radio', { name: 'Any' })).toBeChecked()
  })

  it('swaps no restrictions for a diet, and back', async () => {
    const user = userEvent.setup()
    await openOnboarding()

    await user.click(chip('Diet', 'Halal'))
    expect(chip('Diet', 'Halal')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Diet', 'No restrictions')).toHaveAttribute('aria-pressed', 'false')

    await user.click(chip('Diet', 'No restrictions'))
    expect(chip('Diet', 'No restrictions')).toHaveAttribute('aria-pressed', 'true')
    expect(chip('Diet', 'Halal')).toHaveAttribute('aria-pressed', 'false')
  })

  it('saves the tastes picked and goes on to connecting Chowdeck', async () => {
    const user = userEvent.setup()
    const saves = recordSaves()
    const router = await openOnboarding()

    await user.click(chip('Diet', 'Halal'))
    await user.click(chip('Leave out', 'Pork'))
    await user.click(chip('Leave out', 'Okra'))

    await user.click(screen.getByRole('radio', { name: '₦5k' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: CONNECT_HEADING })).toBeInTheDocument()
    expect(screen.getByText('Step 3 of 3')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding/connect')
    expect(saves.body).toEqual({ diets: ['halal'], leaveOut: ['pork', 'okra'], usualSpend: '5k' })
  })

  it('saves the defaults when nothing is picked', async () => {
    const user = userEvent.setup()
    const saves = recordSaves()
    await openOnboarding()

    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: CONNECT_HEADING })).toBeInTheDocument()
    expect(saves.body).toEqual({ diets: [], leaveOut: [], usualSpend: 'any' })
  })

  it('keeps the tastes on screen when saving fails', async () => {
    const user = userEvent.setup()
    server.use(http.post(apiUrl('/api/profiles'), () => HttpResponse.json({ message: 'Server error' }, { status: 500 })))
    const router = await openOnboarding()

    await user.click(chip('Leave out', 'Shellfish'))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByText("We couldn't save your tastes. Try again.")).toBeInTheDocument()
    expect(chip('Leave out', 'Shellfish')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Continue' })).toBeEnabled()
    expect(router.state.location.pathname).toBe('/onboarding')
  })

  it('goes on to connecting Chowdeck when the profile was already created, for example in another tab', async () => {
    const user = userEvent.setup()

    server.use(
      http.post(apiUrl('/api/profiles'), () => {
        signInAs()
        return HttpResponse.json({ message: 'Profile already exists', statusCode: 409 }, { status: 409 })
      }),
    )
    const router = await openOnboarding()

    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('heading', { name: CONNECT_HEADING })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/onboarding/connect')
  })

  it('skips connecting Chowdeck with "Not now" and opens the chat', async () => {
    const user = userEvent.setup()
    signInAs()
    const router = renderRoute('/onboarding/connect')

    await user.click(await screen.findByRole('button', { name: 'Not now' }))

    expect(await screen.findByRole('heading', { name: HOME_HEADING })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/chat')
  })

  it('sends the user to sign in on Chowdeck, to come back to onboarding', async () => {
    const user = userEvent.setup()
    const redirects = captureExternalRedirects()
    let body: unknown

    server.use(
      http.post(apiUrl('/api/chowdeck/connect'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ authorizationUrl: 'https://chowdeck.test/authorize?state=abc' })
      }),
    )

    signInAs()
    renderRoute('/onboarding/connect')

    await user.click(await screen.findByRole('button', { name: 'Continue to Chowdeck' }))

    await vi.waitFor(() => expect(redirects).toEqual(['https://chowdeck.test/authorize?state=abc']))
    expect(body).toEqual({ returnTo: '/onboarding/connect' })
  })

  it('sends a user who has not finished their tastes back to step 2', async () => {
    signInAs({ profile: false })

    const router = renderRoute('/onboarding/connect')

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/onboarding'))
  })
})
