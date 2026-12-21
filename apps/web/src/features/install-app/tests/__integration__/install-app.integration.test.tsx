import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'

// What Chromium sends when the app can be installed.
function offerInstall() {
  const prompt = vi.fn().mockResolvedValue(undefined)
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome: 'accepted' }),
  })
  window.dispatchEvent(event)
  return prompt
}

describe('Install Chowder (integration)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('opens the browser install prompt from Profile, which can be shown once', async () => {
    signInAs()
    renderRoute('/profile')
    const prompt = offerInstall()

    await userEvent.click(await screen.findByRole('button', { name: /Install Chowder/ }))
    expect(prompt).toHaveBeenCalledOnce()

    await vi.waitFor(() => expect(screen.queryByRole('button', { name: /Install Chowder/ })).not.toBeInTheDocument())
  })

  it('shows the Add to Home Screen steps on an iPhone', async () => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(IPHONE_SAFARI)
    signInAs()
    renderRoute('/profile')

    await userEvent.click(await screen.findByRole('button', { name: /Install Chowder/ }))

    expect(await screen.findByRole('dialog', { name: 'Install Chowder' })).toBeInTheDocument()
    expect(screen.getByText('Scroll down and tap Add to Home Screen.')).toBeInTheDocument()
  })

  it('offers the install from the landing page to visitors', async () => {
    renderRoute('/')
    const prompt = offerInstall()

    await userEvent.click(await screen.findByRole('button', { name: 'Install app' }))
    expect(prompt).toHaveBeenCalledOnce()
  })

  it('leaves the row out where the app cannot be installed', async () => {
    signInAs()
    renderRoute('/profile')

    expect(await screen.findByRole('button', { name: /Sign out/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Install Chowder/ })).not.toBeInTheDocument()
  })
})

describe('Opening the installed app offline (integration)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('says the app is offline instead of something went wrong', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.error()))
    renderRoute('/chat')

    expect(await screen.findByRole('heading', { name: "You're offline" })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
