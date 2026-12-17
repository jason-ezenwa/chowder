import type { ChatResponse, ProfileResponse } from '@chowder/contracts'
import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { createMemoryRouter, parsePath, RouterProvider } from 'react-router'
import { queryClient } from '../../lib/query-client'
import { routes } from '../../routes'
import { apiUrl } from './handlers'
import { server } from './server'

export type TestUser = typeof TEST_USER

export const TEST_USER = {
  id: 'user-1',
  name: 'Ada Obi',
  email: 'ada@example.com',
  emailVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

export function sessionResponse(user: TestUser = TEST_USER) {
  return {
    session: {
      id: 'session-1',
      userId: user.id,
      token: 'token-1',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    user,
  }
}

export const TEST_PROFILE: ProfileResponse = {
  id: 'profile-1',
  diets: ['halal'],
  leaveOut: ['pork'],
  usualSpend: '5k',
  createdAt: '2026-01-02T00:00:00.000Z',
  updatedAt: '2026-01-02T00:00:00.000Z',
}

// The chat before its first message.
export function emptyChat(): ChatResponse {
  return {
    id: null,
    status: 'ready',
    messages: [],
    hasEarlier: false,
    usage: { used: 0, limit: 300, resetsAt: '2026-12-01T00:00:00.000Z' },
  }
}

// Signs the visitor in; `profile: false` is a user who hasn't finished onboarding.
// The email defaults to verified.
export function signInAs({ profile = true, user = TEST_USER }: { profile?: boolean; user?: TestUser } = {}) {
  server.use(
    http.get(apiUrl('/api/auth/get-session'), () => HttpResponse.json(sessionResponse(user))),
    http.get(apiUrl('/api/users/me'), () => HttpResponse.json(user)),
    http.get(apiUrl('/api/profiles/me'), () =>
      profile
        ? HttpResponse.json(TEST_PROFILE)
        : HttpResponse.json({ message: 'Profile not found', statusCode: 404 }, { status: 404 }),
    ),
    // No chat yet; tests that need one override this.
    http.get(apiUrl('/api/chat'), () => HttpResponse.json(emptyChat())),
    // Chowdeck isn't connected; tests that need it connected override this.
    http.get(apiUrl('/api/chowdeck/connection'), () =>
      HttpResponse.json({ status: 'not-connected', defaultAddress: null, connectedAt: null }),
    ),
    // No meal plan yet; tests that need one override this.
    http.get(apiUrl('/api/meal-plans/current'), () => HttpResponse.json({ plan: null })),
  )
}

// Renders the app's real route tree at `path`, loaders included.
// `state`: router state the page opens with, as a navigation inside the app would pass it.
export function renderRoute(path: string, state?: unknown) {
  const router = createMemoryRouter(routes, { initialEntries: [state === undefined ? path : { ...parsePath(path), state }] })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  return router
}
