import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { API_URL, CHOWDECK_AUTHORIZE_URL, CLIENT_IP_HEADER, FAKE_CONTROL_URL, OUTBOX_DIR, WALLET_SHORTFALL } from '../e2e.constants.mjs'
import { CARD_REFUSED } from '../../server/test/fixtures/chowdeck/orders'

const PASSWORD = 'correct-horse-battery'
const CARD = 'visa debit card ending with 4242'
// preparedCheckout's totals: wallet 180000 kobo, card 185000.
const WALLET_TOTAL = '₦1,800'
const CARD_TOTAL = '₦1,850'
// The fake Chowdeck's shortfall (WALLET_SHORTFALL, 52500 kobo), unlike either total.
const WALLET_SHORT_LINE = 'Your Chowdeck wallet is short by ₦525. Top it up in the Chowdeck app or pay by card.'

type Refusal = 'wallet-short' | 'card-refused'
type Scenario = { prepare?: { wallet?: Refusal; card?: Refusal }; confirm?: { wallet?: Refusal; card?: Refusal } }

// The fake Chowdeck in the server process, through fake-apis.mjs's control server.
async function control<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${FAKE_CONTROL_URL}${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${await response.text()}`)
  return (await response.json()) as T
}

const chowdeckRefuses = (scenario: Scenario) => control('PUT', '/chowdeck/scenario', scenario)

async function toolCalls(name: string) {
  const calls = await control<{ name: string; args: Record<string, unknown> }[]>('GET', '/chowdeck/tool-calls')
  return calls.filter((call) => call.name === name)
}

// How Chowdeck charged each order it placed: the payment method its confirmed checkout was prepared with.
const chargedWith = () => control<string[]>('GET', '/chowdeck/confirmed-methods')

async function emailedLink(to: string): Promise<string> {
  let link: string | undefined

  await expect
    .poll(() => {
      const emails = readdirSync(OUTBOX_DIR)
        .sort()
        .map((file) => JSON.parse(readFileSync(join(OUTBOX_DIR, file), 'utf8')) as { to: string | string[]; text: string })
        .filter((email) => [email.to].flat().includes(to))

      link = emails.at(-1)?.text.match(/https?:\/\/\S+/)?.[0]
      return link
    })
    .toBeTruthy()

  return link as string
}

// Chowdeck's sign-in page isn't reachable from the browser: stand in for the user approving there, and
// send the browser back to Chowder with the code, as Chowdeck would.
async function approveOnChowdeck(page: Page) {
  await page.route(`${CHOWDECK_AUTHORIZE_URL}**`, async (route) => {
    const authorizationUrl = route.request().url()
    const { code, state } = await control<{ code: string; state: string }>('POST', '/chowdeck/approve', { url: authorizationUrl })

    const back = new URL(new URL(authorizationUrl).searchParams.get('redirect_uri') as string)
    back.searchParams.set('code', code)
    back.searchParams.set('state', state)

    await route.fulfill({ status: 302, headers: { location: back.toString() } })
  })
}

// Each test's user signs up from their own address, as sign-up is limited per client.
async function fromOwnAddress(page: Page) {
  const ip = `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 254) + 1).join('.')}`
  await page.route(`${API_URL}/**`, (route) => route.continue({ headers: { ...route.request().headers(), [CLIENT_IP_HEADER]: ip } }))
}

// A new user signs up, onboards, connects Chowdeck and picks where food goes, landing in the chat.
async function signUpWithChowdeck(page: Page, email: string) {
  await fromOwnAddress(page)
  await approveOnChowdeck(page)

  await page.goto('/')
  // The hero's call to action; the page repeats it at the bottom.
  await page.getByRole('link', { name: 'Get started' }).first().click()
  await page.getByLabel('Your name').fill('Ada Obi')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible()

  await page.goto(await emailedLink(email))
  await expect(page.getByRole('heading', { name: 'What should I know?' })).toBeVisible()
  await page.getByRole('group', { name: 'Diet' }).getByRole('button', { name: 'Halal' }).click()
  await page.getByRole('radio', { name: '₦5k' }).click()
  await page.getByRole('button', { name: 'Continue' }).click()

  await expect(page.getByRole('heading', { name: 'Connect Chowdeck' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue to Chowdeck' }).click()

  await expect(page.getByRole('heading', { name: 'Where should food go?' })).toBeVisible()
  await page.getByRole('radio', { name: /12 Admiralty Way, Lekki Phase 1/ }).click()
  await page.getByRole('button', { name: 'Get started' }).click()

  await page.waitForURL('**/chat')
}

async function askToOrder(page: Page, restaurant: string) {
  await page.getByLabel('Message').fill(`Order the chilled zobo from ${restaurant}`)
  await page.getByRole('button', { name: 'Send' }).click()

  const card = page.getByRole('region', { name: 'Order quote' })
  await expect(card.getByRole('heading', { name: restaurant })).toBeVisible()
  return card
}

async function switchPayment(page: Page, to: string) {
  const card = page.getByRole('region', { name: 'Order quote' })
  await card.getByRole('button', { name: 'Change payment' }).click()
  await page.getByRole('dialog', { name: 'Pay with' }).getByRole('radio', { name: to }).click()
}

// The settled steps fold away under "N steps"; the user opens them to read a step's note.
async function openSteps(page: Page) {
  await page.getByRole('button', { name: /^\d+ steps$/ }).last().click()
}

async function expectNoOrders(page: Page) {
  await page.goto('/orders')
  await expect(page.getByRole('heading', { name: 'No orders yet' })).toBeVisible()
}

const uniqueEmail = (label: string) => `${label}-${Date.now()}@example.com`

test.describe('ordering from chat', () => {
  test.describe.configure({ timeout: 120_000 })

  test.beforeEach(async () => {
    await control('POST', '/chowdeck/reset')
  })

  test('a connected user orders, confirms with their wallet and sees the order in progress', async ({ page }) => {
    await signUpWithChowdeck(page, uniqueEmail('wallet-order'))

    const card = await askToOrder(page, 'Ember & Leaf')
    await expect(card.getByRole('group', { name: 'Payment' })).toContainText('Wallet')
    await expect(card.getByText(WALLET_TOTAL, { exact: true })).toBeVisible()

    // Nothing is ordered before the tap.
    expect(await toolCalls('confirm_checkout')).toHaveLength(0)

    await card.getByRole('button', { name: 'Confirm order' }).click()

    await expect(card).toHaveCount(0)
    await expect(page.getByText('Placed your order with Ember & Leaf.')).toBeVisible()
    expect(await toolCalls('confirm_checkout')).toHaveLength(1)
    expect(await chargedWith()).toEqual(['wallet'])

    await page.goto('/orders')
    const live = page.getByRole('region', { name: 'Ember & Leaf' })
    await expect(live).toBeVisible()
    // In progress: lit up to Chowdeck's "preparing", short of delivered.
    await expect(live.getByRole('list', { name: 'Progress' }).locator('[aria-current="step"]')).toHaveText('Preparing')
    await expect(page.getByRole('heading', { name: 'Past orders' })).toHaveCount(0)
  })

  test('two orders, one paid by wallet and one by the saved card, both show on the Orders page', async ({ page }) => {
    await signUpWithChowdeck(page, uniqueEmail('two-orders'))

    const first = await askToOrder(page, 'Ember & Leaf')
    await expect(first.getByRole('group', { name: 'Payment' })).toContainText('Wallet')
    await first.getByRole('button', { name: 'Confirm order' }).click()
    await expect(page.getByText('Placed your order with Ember & Leaf.')).toBeVisible()

    const second = await askToOrder(page, 'Kilo Grill')
    await expect(second.getByRole('group', { name: 'Payment' })).toContainText('Wallet')
    await switchPayment(page, CARD)
    await expect(second.getByRole('group', { name: 'Payment' })).toContainText(CARD)
    await expect(second.getByText(CARD_TOTAL, { exact: true })).toBeVisible()
    await second.getByRole('button', { name: 'Confirm order' }).click()

    await expect(second).toHaveCount(0)
    await expect(page.getByText('Placed your order with Kilo Grill.')).toBeVisible()
    expect(await toolCalls('confirm_checkout')).toHaveLength(2)
    // Chowdeck charged the first to the wallet and the second to the card, not a stale wallet checkout.
    expect(await chargedWith()).toEqual(['wallet', 'card'])

    await page.goto('/orders')
    // The newest unfinished order leads; the first is listed below it.
    await expect(page.getByRole('region', { name: 'Kilo Grill' })).toBeVisible()
    const earlier = page.getByRole('listitem').filter({ hasText: 'Ember & Leaf' })
    await expect(earlier).toBeVisible()
    await expect(earlier).toContainText(WALLET_TOTAL)

    // Each order kept the payment it was confirmed with.
    await earlier.getByRole('link', { name: /^Ember & Leaf/ }).click()
    await expect(page.getByText('Paid with Wallet', { exact: true })).toBeVisible()

    await page.goto('/orders')
    await page.getByRole('region', { name: 'Kilo Grill' }).getByRole('link', { name: 'Kilo Grill' }).click()
    await expect(page.getByText(`Paid with ${CARD}`, { exact: true })).toBeVisible()
  })

  test.describe('the wallet is short', () => {
    test('switching to the wallet says by how much, and keeps the card', async ({ page }) => {
      await signUpWithChowdeck(page, uniqueEmail('wallet-short-switch'))

      const card = await askToOrder(page, 'Ember & Leaf')
      await switchPayment(page, CARD)
      await expect(card.getByRole('group', { name: 'Payment' })).toContainText(CARD)

      await chowdeckRefuses({ prepare: { wallet: 'wallet-short' } })
      await switchPayment(page, 'Wallet')

      await expect(card.getByText(WALLET_SHORT_LINE)).toBeVisible()
      await expect(card.getByRole('group', { name: 'Payment' })).toContainText(CARD)
      await expect(card.getByText(CARD_TOTAL, { exact: true })).toBeVisible()
    })

    test('confirming says the wallet is short and places no order', async ({ page }) => {
      await signUpWithChowdeck(page, uniqueEmail('wallet-short-confirm'))

      const card = await askToOrder(page, 'Ember & Leaf')
      await expect(card.getByRole('group', { name: 'Payment' })).toContainText('Wallet')

      await chowdeckRefuses({ confirm: { wallet: 'wallet-short' } })
      await card.getByRole('button', { name: 'Confirm order' }).click()

      await expect(card).toHaveCount(0)
      // The agent hears the shortfall Chowdeck gave.
      await expect(page.getByText(`I couldn't place your order with Ember & Leaf: your wallet is short by ${WALLET_SHORTFALL} kobo.`)).toBeVisible()
      expect(await toolCalls('confirm_checkout')).toHaveLength(1)

      await openSteps(page)
      await expect(page.getByText('Not enough in your Chowdeck wallet')).toBeVisible()

      await expectNoOrders(page)
    })
  })

  test.describe('the card is refused', () => {
    test('switching to the card gives Chowdeck’s reason, and keeps the wallet', async ({ page }) => {
      await signUpWithChowdeck(page, uniqueEmail('card-refused-switch'))

      const card = await askToOrder(page, 'Ember & Leaf')
      await expect(card.getByRole('group', { name: 'Payment' })).toContainText('Wallet')

      await chowdeckRefuses({ prepare: { card: 'card-refused' } })
      await switchPayment(page, CARD)

      await expect(card.getByText(`Chowdeck refused this card: ${CARD_REFUSED.message}`)).toBeVisible()
      await expect(card.getByRole('group', { name: 'Payment' })).toContainText('Wallet')
      await expect(card.getByText(WALLET_TOTAL, { exact: true })).toBeVisible()
    })

    test('confirming says Chowdeck refused the card and places no order', async ({ page }) => {
      await signUpWithChowdeck(page, uniqueEmail('card-refused-confirm'))

      const card = await askToOrder(page, 'Ember & Leaf')
      await switchPayment(page, CARD)
      await expect(card.getByRole('group', { name: 'Payment' })).toContainText(CARD)

      await chowdeckRefuses({ confirm: { card: 'card-refused' } })
      await card.getByRole('button', { name: 'Confirm order' }).click()

      await expect(card).toHaveCount(0)
      // The agent hears Chowdeck's own reason.
      await expect(page.getByText(`I couldn't place your order with Ember & Leaf: Chowdeck said "${CARD_REFUSED.message}"`)).toBeVisible()
      expect(await toolCalls('confirm_checkout')).toHaveLength(1)

      await openSteps(page)
      await expect(page.getByText('Chowdeck refused your card')).toBeVisible()

      await expectNoOrders(page)
    })
  })
})
