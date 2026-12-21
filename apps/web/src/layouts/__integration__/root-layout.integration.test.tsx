import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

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
