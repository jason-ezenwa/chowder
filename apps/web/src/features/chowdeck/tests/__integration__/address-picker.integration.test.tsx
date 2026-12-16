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

const PICKER = '/connect/chowdeck/address?returnTo=/profile/connected-apps'

async function openPicker(path = PICKER, state?: unknown) {
  signInAs()
  serveConnection(connection('connected'))
  const router = renderRoute(path, state)
  await screen.findByRole('heading', { name: 'Where should food go?' })
  return router
}

function addressList() {
  return screen.findByRole('radiogroup', { name: 'Delivery address' })
}

describe('Address picker (integration)', () => {
  it('selects the only address, and saves it as the default', async () => {
    const user = userEvent.setup()
    serveSavedAddresses([HOME_ADDRESS])
    const defaults = recordDefaultChanges([HOME_ADDRESS])
    const router = await openPicker()

    const list = await addressList()
    expect(within(list).getByRole('radio', { name: /Home/ })).toBeChecked()
    expect(screen.getByText('Chowdeck connected')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/profile/connected-apps'))
    expect(defaults).toEqual([HOME_ADDRESS.id])
  })

  it('selects nothing when there are several, until one is picked', async () => {
    const user = userEvent.setup()
    serveSavedAddresses([HOME_ADDRESS, WORK_ADDRESS])
    const defaults = recordDefaultChanges([HOME_ADDRESS, WORK_ADDRESS])
    await openPicker()

    const list = await addressList()
    for (const radio of within(list).getAllByRole('radio')) expect(radio).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Continue' })).toBeDisabled()

    await user.click(within(list).getByRole('radio', { name: /Work/ }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    await vi.waitFor(() => expect(defaults).toEqual([WORK_ADDRESS.id]))
  })

  it('finishes onboarding with "Get started" and opens the chat', async () => {
    const user = userEvent.setup()
    serveSavedAddresses([HOME_ADDRESS])
    recordDefaultChanges([HOME_ADDRESS])
    const router = await openPicker('/connect/chowdeck/address?returnTo=/onboarding/connect')

    await addressList()
    await user.click(screen.getByRole('button', { name: 'Get started' }))

    expect(await screen.findByRole('heading', { name: 'What are you in the mood for?' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/chat')
  })

  it('selects an address just added', async () => {
    serveSavedAddresses([HOME_ADDRESS, WORK_ADDRESS])
    await openPicker(PICKER, { addedAddressId: WORK_ADDRESS.id })

    const list = await addressList()
    expect(within(list).getByRole('radio', { name: /Work/ })).toBeChecked()
    expect(within(list).getByRole('radio', { name: /Home/ })).not.toBeChecked()
  })

  it('opens the add flow, to come back here', async () => {
    const user = userEvent.setup()
    serveSavedAddresses([HOME_ADDRESS])
    const router = await openPicker()

    await user.click(await screen.findByRole('button', { name: 'Add an address' }))

    expect(await screen.findByRole('searchbox', { name: 'Search for an address' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile/delivery-addresses/add')

    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      '/connect/chowdeck/address?returnTo=%2Fprofile%2Fconnected-apps',
    )
  })

  it('connects again for where the flow started when Chowdeck signs the user out while adding', async () => {
    const user = userEvent.setup()
    serveSavedAddresses([HOME_ADDRESS])

    server.use(
      http.get(apiUrl('/api/chowdeck/addresses/search'), () => chowdeckError('chowdeck-reconnect-required', 409)),
    )

    const router = await openPicker('/connect/chowdeck/address?returnTo=/chat')

    await user.click(await screen.findByRole('button', { name: 'Add an address' }))
    await user.type(await screen.findByRole('searchbox', { name: 'Search for an address' }), '12 Admiralty')

    expect(await screen.findByRole('heading', { name: 'Connect Chowdeck' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?returnTo=%2Fchat')
  })

  it('says so when Chowdeck is not responding', async () => {
    server.use(http.get(apiUrl('/api/chowdeck/addresses'), () => chowdeckError('chowdeck-unavailable', 503)))
    await openPicker()

    expect(await screen.findByText("Chowdeck isn't responding. Try again.")).toBeInTheDocument()
  })

  it('sends the user to connect again when Chowdeck signed them out', async () => {
    server.use(http.get(apiUrl('/api/chowdeck/addresses'), () => chowdeckError('chowdeck-reconnect-required', 409)))
    const router = await openPicker()

    expect(await screen.findByRole('heading', { name: 'Connect Chowdeck' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/connect/chowdeck')
    expect(router.state.location.search).toBe('?returnTo=%2Fprofile%2Fconnected-apps')
  })
})
