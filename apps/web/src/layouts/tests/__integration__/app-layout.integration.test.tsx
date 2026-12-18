import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { serveOrders } from '@/features/orders/tests/__integration__/order-fixtures'
import { renderRoute, signInAs } from '@/test/integration/render-route'

describe('App shell (integration)', () => {
  it('shows Chat, Orders and Profile, with the current page marked', async () => {
    signInAs()
    serveOrders([])
    const router = renderRoute('/orders')

    const nav = within(await screen.findByRole('navigation', { name: 'Main' }))

    expect(nav.getAllByRole('link').map((link) => link.textContent)).toEqual(['Chat', 'Orders', 'Profile'])
    expect(nav.getByRole('link', { name: 'Orders' })).toHaveAttribute('aria-current', 'page')
    expect(nav.getByRole('link', { name: 'Chat' })).not.toHaveAttribute('aria-current')

    await userEvent.click(nav.getByRole('link', { name: 'Profile' }))

    expect(router.state.location.pathname).toBe('/profile')
    expect(await nav.findByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page')
    expect(nav.getByRole('link', { name: 'Orders' })).not.toHaveAttribute('aria-current')
  })

  it('shows the empty orders page', async () => {
    signInAs()
    serveOrders([])
    renderRoute('/orders')

    expect(await screen.findByRole('heading', { name: 'Orders', level: 1 })).toBeInTheDocument()
    expect(await screen.findByText('No orders yet')).toBeInTheDocument()
  })
})
