import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import {
  chowdeckError,
  connection,
  HOME_ADDRESS,
  recordDefaultChanges,
  serveConnection,
  serveSavedAddresses,
  WORK_ADDRESS,
} from './chowdeck-fixtures'

const CONNECT_FROM_ADDRESSES = '/connect/chowdeck?returnTo=%2Fprofile%2Fdelivery-addresses'

async function openConnected() {
  signInAs()
  serveConnection(connection('connected', { id: HOME_ADDRESS.id, label: 'Home' }))
  serveSavedAddresses([HOME_ADDRESS, WORK_ADDRESS])
  const router = renderRoute('/profile/delivery-addresses')
  const list = await screen.findByRole('radiogroup', { name: 'Delivery address' })
  return { router, list }
}

describe('Delivery addresses (integration)', () => {
  it('shows the saved addresses with the default picked, and saves a new pick straight away', async () => {
    const user = userEvent.setup()
    const defaults = recordDefaultChanges([HOME_ADDRESS, WORK_ADDRESS])
    const { list } = await openConnected()

    expect(within(list).getByRole('radio', { name: /Home/ })).toBeChecked()

    await user.click(within(list).getByRole('radio', { name: /Work/ }))

    await vi.waitFor(() => expect(defaults).toEqual([WORK_ADDRESS.id]))
    expect(within(list).getByRole('radio', { name: /Work/ })).toBeChecked()
  })

  it('puts the default back and says so when saving the pick fails', async () => {
    const user = userEvent.setup()
    server.use(http.patch(apiUrl('/api/chowdeck/connection'), () => chowdeckError('chowdeck-unavailable', 503)))
    const { list } = await openConnected()

    await user.click(within(list).getByRole('radio', { name: /Work/ }))

    expect(await screen.findByText("Chowdeck isn't responding. Try again.")).toBeInTheDocument()
    expect(within(list).getByRole('radio', { name: /Home/ })).toBeChecked()
  })

  it('opens the add flow, to come back here', async () => {
    const user = userEvent.setup()
    await openConnected()

    await user.click(screen.getByRole('button', { name: 'Add an address' }))

    expect(await screen.findByRole('searchbox', { name: 'Search for an address' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/profile/delivery-addresses')
  })

  it.each([
    ['not-connected', 'Connect Chowdeck'],
    ['reconnect-required', 'Reconnect Chowdeck'],
  ] as const)('points to the connect flow when Chowdeck is %s', async (status, action) => {
    signInAs()
    serveConnection(connection(status))

    renderRoute('/profile/delivery-addresses')

    expect(await screen.findByRole('link', { name: action })).toHaveAttribute('href', CONNECT_FROM_ADDRESSES)
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })
})
