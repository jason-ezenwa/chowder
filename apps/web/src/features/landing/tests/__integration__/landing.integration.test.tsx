import { screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

const HEADLINE = 'Today’s lunch: sorted.'

// The page is the same for everyone; sign-up and sign-in send a signed-in visitor on to the chat.
function expectTheWayIn() {
  for (const link of screen.getAllByRole('link', { name: 'Get started' })) expect(link).toHaveAttribute('href', '/sign-up')
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/sign-in')
}

describe('Landing (integration)', () => {
  it('shows a signed-out visitor the landing page, with Get started and Sign in', async () => {
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Chowder offers three lunches and you choose one/ })).toBeInTheDocument()
    expectTheWayIn()
    expect(router.state.location.pathname).toBe('/')
  })

  it('shows a signed-in user the same page, without redirecting', async () => {
    signInAs()
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expectTheWayIn()
    expect(router.state.location.pathname).toBe('/')
  })

  it('still shows the landing page when the API cannot be reached', async () => {
    server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.error()))
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expectTheWayIn()
    expect(router.state.location.pathname).toBe('/')
  })

  it('paints the browser chrome Mist on the landing page only', async () => {
    const router = renderRoute('/')
    await screen.findByRole('heading', { level: 1, name: HEADLINE })
    expect(document.documentElement).toHaveAttribute('data-chrome', 'mist')

    await router.navigate('/sign-in')

    await waitFor(() => expect(document.documentElement).not.toHaveAttribute('data-chrome'))
  })
})
