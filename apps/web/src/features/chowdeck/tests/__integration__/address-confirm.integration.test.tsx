import type { SavedAddress } from '@chowder/contracts'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'
import {
  chowdeckError,
  connection,
  HOME_ADDRESS,
  RESOLVED_ADDRESS,
  recordDefaultChanges,
  serveConnection,
  serveSavedAddresses,
} from './chowdeck-fixtures'

const PICKER = '/connect/chowdeck/address?returnTo=%2Fprofile%2Fconnected-apps'

const SAVED: SavedAddress = {
  id: 103,
  prettyName: RESOLVED_ADDRESS.prettyName,
  tag: 'work',
  street: RESOLVED_ADDRESS.street,
  houseNumber: 'Flat 4B',
  floor: '2nd',
  city: RESOLVED_ADDRESS.city,
  state: RESOLVED_ADDRESS.state,
  country: RESOLVED_ADDRESS.country,
}

// Saves the address, after which it's among the saved addresses.
function recordSaves() {
  const bodies: unknown[] = []

  server.use(
    http.post(apiUrl('/api/chowdeck/addresses'), async ({ request }) => {
      bodies.push(await request.json())
      serveSavedAddresses([HOME_ADDRESS, SAVED])
      return HttpResponse.json({ address: SAVED }, { status: 201 })
    }),
  )

  return bodies
}

async function openConfirm(back: string, setAsDefault = false) {
  signInAs()
  serveConnection(connection('connected'))
  serveSavedAddresses([HOME_ADDRESS])

  const router = renderRoute('/profile/delivery-addresses/add/confirm', {
    back,
    setAsDefault,
    address: RESOLVED_ADDRESS,
  })

  await screen.findByRole('button', { name: 'Save address' })
  return router
}

describe('Address confirm (integration)', () => {
  it('saves the address with its details and goes back to the picker with it selected', async () => {
    const user = userEvent.setup()
    const saves = recordSaves()
    const router = await openConfirm(PICKER)

    expect(screen.getByText('12 Admiralty Way')).toBeInTheDocument()
    await user.type(screen.getByLabelText('House or flat'), 'Flat 4B')
    await user.type(screen.getByLabelText('Floor'), '2nd')
    await user.click(screen.getByRole('button', { name: 'Work' }))
    await user.click(screen.getByRole('button', { name: 'Save address' }))

    const list = await screen.findByRole('radiogroup', { name: 'Delivery address' })
    expect(within(list).getByRole('radio', { name: /Work/ })).toBeChecked()
    expect(router.state.location.pathname).toBe('/connect/chowdeck/address')
    expect(saves).toEqual([{ ...RESOLVED_ADDRESS, houseNumber: 'Flat 4B', floor: '2nd', tag: 'work' }])
  })

  it('makes the new address the default when added from Delivery addresses', async () => {
    const user = userEvent.setup()
    recordSaves()
    const defaults = recordDefaultChanges([HOME_ADDRESS, SAVED])
    const router = await openConfirm('/profile/delivery-addresses', true)

    await user.click(screen.getByRole('button', { name: 'Save address' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/profile/delivery-addresses'))
    expect(defaults).toEqual([SAVED.id])
  })

  it.each([
    ['chowdeck-unavailable', 503, "Chowdeck isn't responding. Try again."],
    ['chowdeck-request-failed', 422, "Chowdeck couldn't do that. Check the address and try again."],
  ])('says so when saving fails with %s', async (code, status, message) => {
    const user = userEvent.setup()
    server.use(http.post(apiUrl('/api/chowdeck/addresses'), () => chowdeckError(code, status)))
    await openConfirm(PICKER)

    await user.click(screen.getByRole('button', { name: 'Save address' }))

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save address' })).toBeEnabled()
  })

  it('sends the user to connect again when Chowdeck signed them out', async () => {
    const user = userEvent.setup()
    server.use(http.post(apiUrl('/api/chowdeck/addresses'), () => chowdeckError('chowdeck-reconnect-required', 409)))
    const router = await openConfirm(PICKER)

    await user.click(screen.getByRole('button', { name: 'Save address' }))

    expect(await screen.findByRole('heading', { name: 'Connect Chowdeck' })).toBeInTheDocument()
    expect(router.state.location.search).toBe('?returnTo=%2Fprofile%2Fdelivery-addresses')
  })

  it('opens the search when there is no address to confirm', async () => {
    signInAs()

    const router = renderRoute('/profile/delivery-addresses/add/confirm')

    expect(await screen.findByRole('searchbox', { name: 'Search for an address' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile/delivery-addresses/add')
  })
})
