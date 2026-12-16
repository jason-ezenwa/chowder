import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, TEST_USER } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

async function fillAndSubmit({ name = 'Ada Obi' }: { name?: string } = {}) {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Your name'), name)
  await user.type(screen.getByLabelText('Email'), 'ada@example.com')
  await user.type(screen.getByLabelText('Password'), 'correct-horse')
  await user.click(screen.getByRole('button', { name: 'Create account' }))
}

describe('Sign up (integration)', () => {
  it('creates the account and asks to check email', async () => {
    let body: unknown
    server.use(
      http.post(apiUrl('/api/auth/sign-up/email'), async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ token: null, user: { ...TEST_USER, emailVerified: false } })
      }),
    )
    const router = renderRoute('/sign-up')

    await fillAndSubmit()

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument()
    expect(screen.getByText("We sent a link to ada@example.com. Open it to confirm it's you, then you'll pick your tastes.")).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/verify-email')
    expect(body).toEqual({
      name: 'Ada Obi',
      email: 'ada@example.com',
      password: 'correct-horse',
    })
  })

  it('explains when there were too many attempts', async () => {
    server.use(
      http.post(apiUrl('/api/auth/sign-up/email'), () =>
        HttpResponse.json({ message: 'Too many requests. Please try again later.' }, { status: 429 }),
      ),
    )
    renderRoute('/sign-up')

    await fillAndSubmit()

    expect(await screen.findByText('Too many attempts. Try again in a few minutes.')).toBeInTheDocument()
  })

  it('shows the password on request, and hides it again', async () => {
    const user = userEvent.setup()
    renderRoute('/sign-up')

    const password = await screen.findByLabelText('Password')
    await user.type(password, 'correct-horse')
    expect(password).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password).toHaveAttribute('type', 'password')
  })

  it('refuses a name with a link before sending anything', async () => {
    let called = false
    server.use(
      http.post(apiUrl('/api/auth/sign-up/email'), () => {
        called = true
        return HttpResponse.json({ token: null, user: null })
      }),
    )
    renderRoute('/sign-up')

    await fillAndSubmit({ name: 'Claim https://bit.ly/x' })

    expect(await screen.findByText("Names can't include web addresses.")).toBeInTheDocument()
    expect(called).toBe(false)
  })

  it("shows the server's name check on the name field", async () => {
    server.use(
      http.post(apiUrl('/api/auth/sign-up/email'), () =>
        HttpResponse.json({ code: 'INVALID_NAME', message: 'Enter your name.' }, { status: 400 }),
      ),
    )
    renderRoute('/sign-up')

    await fillAndSubmit()

    expect(await screen.findByText('Enter your name.')).toBeInTheDocument()
    expect(screen.getByLabelText('Your name')).toHaveAttribute('aria-invalid', 'true')
  })
})
