import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

const HEADLINE = 'Today’s lunch: sorted.'

describe('Landing (integration)', () => {
  it('shows a signed-out visitor the landing page, with sign-up and sign-in', async () => {
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')

    expect(screen.getAllByRole('link', { name: 'Get started' })[0]).toHaveAttribute('href', '/sign-up')
    expect(screen.getAllByRole('link', { name: 'I already have an account' })[0]).toHaveAttribute('href', '/sign-in')
  })

  it('keeps a signed-in user on the landing page, with a way into the chat', async () => {
    signInAs()
    const router = renderRoute('/')

    expect((await screen.findAllByRole('link', { name: 'Open Chowder' }))[0]).toHaveAttribute('href', '/chat')
    expect(screen.getByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Get started' })).not.toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('still shows the landing page when the API cannot be reached', async () => {
    server.use(http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.error()))
    const router = renderRoute('/')

    expect(await screen.findByRole('heading', { level: 1, name: HEADLINE })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Get started' })[0]).toHaveAttribute('href', '/sign-up')
    expect(router.state.location.pathname).toBe('/')
  })
})
