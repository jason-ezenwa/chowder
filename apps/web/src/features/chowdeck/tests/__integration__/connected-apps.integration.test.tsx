import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import { connection, serveConnection } from './chowdeck-fixtures'

const CONNECT_FROM_APPS = '/connect/chowdeck?returnTo=%2Fprofile%2Fconnected-apps'

async function openConnectedApps() {
  renderRoute('/profile/connected-apps')
  return screen.findByRole('region', { name: 'Chowdeck' })
}

describe('Connected apps (integration)', () => {
  it('shows a connected Chowdeck, and disconnects it', async () => {
    const user = userEvent.setup()
    signInAs()
    serveConnection(connection('connected'))
    let deleted = false

    server.use(
      http.delete(apiUrl('/api/chowdeck/connection'), () => {
        deleted = true
        serveConnection(connection('not-connected'))
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const card = await openConnectedApps()
    expect(await within(card).findByText('Connected')).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Disconnect' }))

    expect(await within(card).findByText('Not connected')).toBeInTheDocument()
    expect(deleted).toBe(true)
    expect(within(card).getByRole('link', { name: 'Connect' })).toHaveAttribute('href', CONNECT_FROM_APPS)
    expect(within(card).queryByRole('button', { name: 'Disconnect' })).not.toBeInTheDocument()
  })

  it('offers to reconnect when Chowdeck signed the user out', async () => {
    signInAs()
    serveConnection(connection('reconnect-required'))

    const card = await openConnectedApps()

    expect(await within(card).findByRole('link', { name: 'Reconnect' })).toHaveAttribute('href', CONNECT_FROM_APPS)
    expect(within(card).queryByRole('button', { name: 'Disconnect' })).not.toBeInTheDocument()
  })

  it('offers to connect when Chowdeck is not connected', async () => {
    signInAs()

    const card = await openConnectedApps()

    expect(await within(card).findByText('Not connected')).toBeInTheDocument()
    expect(within(card).getByRole('link', { name: 'Connect' })).toHaveAttribute('href', CONNECT_FROM_APPS)
    expect(screen.getByText('More delivery services will show up here as Chowder adds them.')).toBeInTheDocument()
  })

  it('goes back to the profile', async () => {
    signInAs()
    await openConnectedApps()

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/profile')
  })
})
