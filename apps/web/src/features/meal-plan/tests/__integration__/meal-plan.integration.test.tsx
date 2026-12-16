import type { MealPlan, MealPlanResponse } from '@chowder/contracts'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { meal } from '@/features/sessions/tests/__integration__/session-fixtures'
import { apiUrl } from '@/test/integration/handlers'
import { renderRoute, signInAs } from '@/test/integration/render-route'
import { server } from '@/test/integration/server'

const PLAN: MealPlan = {
  weekOf: '2026-12-14',
  days: [
    { day: 'mon', meal: meal() },
    { day: 'tue', meal: meal({ title: 'Beef suya salad', restaurant: 'Kilo Grill', price: 500000, itemId: 22 }) },
    { day: 'wed', meal: meal({ title: 'Ofada rice with ayamase', restaurant: 'Mama Tee’s Kitchen', price: 480000, itemId: 23 }) },
  ],
  total: 1400000,
  currency: 'NGN',
  updatedAt: '2026-12-14T09:00:00.000Z',
}

function servePlan(response: MealPlanResponse) {
  server.use(http.get(apiUrl('/api/meal-plans/current'), () => HttpResponse.json(response)))
}

describe('Meal plan (integration)', () => {
  // Wednesday of the plan's week, in Lagos.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-16T12:00:00Z') })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("shows this week's estimated total, then a plain row a day", async () => {
    signInAs()
    servePlan({ plan: PLAN })
    renderRoute('/profile/meal-plan')

    expect(await screen.findByText('₦14,000')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'This week' })).toBeInTheDocument()
    expect(screen.getByText('Three lunches, estimated')).toBeInTheDocument()

    const list = screen.getByRole('list', { name: 'Lunches' })
    const rows = within(list).getAllByRole('listitem')

    expect(rows.map((row) => row.textContent)).toEqual([
      'MonGrilled chicken jollof bowlEmber & Leaf₦4,200',
      'TueBeef suya saladKilo Grill₦5,000',
      'WedOfada rice with ayamaseMama Tee’s Kitchen₦4,800',
    ])

    expect(list.querySelector('img')).toBeNull()
  })

  it('points to the chat when there is no plan yet', async () => {
    const user = userEvent.setup()
    signInAs()
    const router = renderRoute('/profile/meal-plan')

    expect(await screen.findByRole('heading', { name: 'No meal plan yet' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit plan' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('link', { name: 'Plan my week' }))

    expect(await screen.findByRole('textbox', { name: 'Message' })).toHaveValue('Plan my lunches this week')
    expect(router.state.location.pathname).toBe('/chat')
  })

  it('opens the chat with "Change my meal plan: " ready to finish from the pencil', async () => {
    const user = userEvent.setup()
    signInAs()
    servePlan({ plan: PLAN })
    const router = renderRoute('/profile/meal-plan')

    await user.click(await screen.findByRole('link', { name: 'Edit plan' }))

    const field = await screen.findByRole('textbox', { name: 'Message' })
    expect(field).toHaveValue('Change my meal plan: ')
    await waitFor(() => expect(field).toHaveFocus())
    expect(router.state.location.pathname).toBe('/chat')
  })

  it('says so when the plan does not load, and loads it on retry', async () => {
    const user = userEvent.setup()
    signInAs()
    servePlan({ plan: PLAN })

    // The first read fails; MSW checks the newest handler first.
    server.use(
      http.get(apiUrl('/api/meal-plans/current'), () => HttpResponse.json({ statusCode: 400, message: 'Bad' }, { status: 400 }), {
        once: true,
      }),
    )

    renderRoute('/profile/meal-plan')

    expect(await screen.findByText("We couldn't load your meal plan. Try again.")).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByText('₦14,000')).toBeInTheDocument()
  })

  it('sums up the plan on the profile hub and opens it from there', async () => {
    const user = userEvent.setup()
    signInAs()
    servePlan({ plan: PLAN })
    const router = renderRoute('/profile')

    const row = await screen.findByRole('link', { name: /Meal plan/ })
    await waitFor(() => expect(row).toHaveTextContent('This week · ₦14,000'))
    await user.click(row)

    expect(await screen.findByText('Three lunches, estimated')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/profile/meal-plan')
  })
})

