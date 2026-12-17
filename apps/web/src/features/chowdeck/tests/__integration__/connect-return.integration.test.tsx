import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { connectReplyMessage, serveChat, storedChat, userMessage } from '@/features/sessions/tests/__integration__/session-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import {
  captureExternalRedirects,
  connection,
  HOME_ADDRESS,
  recordDefaultChanges,
  serveConnection,
  serveSavedAddresses,
} from './chowdeck-fixtures'

const ASKED = 'Lunch under ₦5k'

// From the chat's connect card, off to Chowdeck's sign-in, then back at `callback` as the browser would.
async function connectFromChat(callback: string) {
  const user = userEvent.setup()
  const redirects = captureExternalRedirects()
  signInAs()
  serveChat(storedChat({ messages: [userMessage('msg-1', 'Hi'), userMessage('msg-2', ASKED), connectReplyMessage('connect')] }))
  serveSavedAddresses([HOME_ADDRESS])
  recordDefaultChanges([HOME_ADDRESS])

  server.use(
    http.post(apiUrl('/api/chowdeck/connect'), () => HttpResponse.json({ authorizationUrl: 'https://chowdeck.test/authorize' })),
    http.post(apiUrl('/api/chowdeck/callback'), () => {
      serveConnection(connection('connected'))
      return HttpResponse.json({ returnTo: '/chat' })
    }),
  )

  const router = renderRoute('/chat')

  await user.click(await screen.findByRole('link', { name: 'Connect Chowdeck' }))
  await user.click(await screen.findByRole('button', { name: 'Continue to Chowdeck' }))
  await vi.waitFor(() => expect(redirects).toHaveLength(1))
  await router.navigate(callback)

  return { user, router }
}

describe('Connecting from the chat (integration)', () => {
  it('comes back to the chat with the message the card answered in the composer, once', async () => {
    const { user, router } = await connectFromChat('/connect/chowdeck/callback?code=the-code&state=the-state')

    await screen.findByRole('radiogroup', { name: 'Delivery address' })
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue(ASKED)
    expect(router.state.location.pathname).toBe('/chat')

    // Connecting again from elsewhere doesn't bring it back.
    await router.navigate('/connect/chowdeck/address?returnTo=/chat')
    await screen.findByRole('radiogroup', { name: 'Delivery address' })
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/chat'))
    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue('')
  })

  it('puts the message back in the composer when the user leaves a cancelled sign-in with "Not now"', async () => {
    const { user, router } = await connectFromChat('/connect/chowdeck/callback?error=access_denied')

    await user.click(await screen.findByRole('link', { name: 'Not now' }))

    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue(ASKED)
    expect(router.state.location.pathname).toBe('/chat')
  })
})
