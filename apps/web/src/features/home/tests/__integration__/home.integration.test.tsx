import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderRoute } from '@/test/integration/render-route'

describe('Chat tab (integration)', () => {
  it('sends a signed-out visitor to sign-in', async () => {
    const router = renderRoute('/chat')

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/sign-in')
  })
})
