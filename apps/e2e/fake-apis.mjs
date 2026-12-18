// Preloaded into the server process, so the stack runs with no real keys.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { AGENT_REPLY, FAKE_CONTROL_PORT, OUTBOX_DIR, PLAN, WALLET_SHORTFALL } from './e2e.constants.mjs'
// Built by start-stack.mjs from the server tests' fake Chowdeck and fixtures.
import {
  CARD_REFUSED,
  CONFIRMED,
  fakeChowdeck,
  json,
  orderStatus,
  preparedCheckout,
  refused,
  WALLET_SHORT,
} from './.fake-chowdeck/fake-chowdeck.mjs'

const encoder = new TextEncoder()

// Server-sent events in the Messages API's streaming format.
function stream(block, stopReason) {
  const events = [
    ['message_start', { message: { id: 'msg_e2e', type: 'message', role: 'assistant', model: 'e2e', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } }],
    ...blockEvents(block),
    ['message_delta', { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 20 } }],
    ['message_stop', {}],
  ]

  const body = events.map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify({ type: event, ...data })}\n\n`).join('')
  return new HttpResponse(encoder.encode(body), { headers: { 'content-type': 'text/event-stream' } })
}

function blockEvents(block) {
  const start = block.type === 'text' ? { type: 'text', text: '' } : { type: 'tool_use', id: block.id, name: block.name, input: {} }
  const delta = block.type === 'text' ? { type: 'text_delta', text: block.text } : { type: 'input_json_delta', partial_json: JSON.stringify(block.input) }

  return [
    ['content_block_start', { index: 0, content_block: start }],
    ['content_block_delta', { index: 0, delta }],
    ['content_block_stop', { index: 0 }],
  ]
}

const blocks = (message) => (typeof message.content === 'string' ? [{ type: 'text', text: message.content }] : message.content)

const blockText = (content) =>
  typeof content === 'string' ? content : (content ?? []).filter((part) => part.type === 'text').map((part) => part.text).join('')

// The turn so far: the user's latest words, then each tool the agent called since, with its result if any.
function currentTurn(body) {
  const start = body.messages.findLastIndex(
    (message) => message.role === 'user' && blocks(message).some((part) => part.type === 'text') && !blocks(message).some((part) => part.type === 'tool_result'),
  )

  const userText = blockText(blocks(body.messages[start]))
  const calls = []

  for (const message of body.messages.slice(start + 1)) {
    for (const part of blocks(message)) {
      if (part.type === 'tool_use') calls.push({ id: part.id, name: part.name, input: part.input, result: undefined })
      if (part.type === 'tool_result') {
        const call = calls.find((each) => each.id === part.tool_use_id)
        if (call) call.result = blockText(part.content)
      }
    }
  }

  return { userText, calls }
}

// A scripted ordering agent: quote_order, then place_order with the quote's id, then a reply that says
// what place_order's result said. The restaurant is whatever follows "from" in the user's message.
const ORDER_IDS = { vendor_id: 174948, cart_id: 90210, address_id: 501 }

function orderingStep({ userText, calls }) {
  const restaurant = userText.match(/from (.+?)\.?$/i)?.[1] ?? 'Ember & Leaf'
  const last = calls.at(-1)
  const step = calls.length

  if (!last) {
    return stream({ type: 'tool_use', id: `toolu_quote_${Date.now()}`, name: 'quote_order', input: { ...ORDER_IDS, restaurant_name: restaurant } }, 'tool_use')
  }

  if (last.name === 'quote_order' && last.result !== undefined) {
    const quoteId = last.result.match(/"quote_id"\s*:\s*"([a-f0-9]{24})"/)?.[1]
    if (!quoteId) return stream({ type: 'text', text: `I couldn't get a quote from ${restaurant}.` }, 'end_turn')
    return stream({ type: 'tool_use', id: `toolu_place_${step}_${Date.now()}`, name: 'place_order', input: { quote_id: quoteId } }, 'tool_use')
  }

  return stream({ type: 'text', text: orderReply(restaurant, last.name === 'place_order' ? last.result : undefined) }, 'end_turn')
}

// The first value under `key` anywhere in a parsed tool result.
function field(value, key) {
  if (!value || typeof value !== 'object') return undefined
  if (key in value) return value[key]
  for (const child of Object.values(value)) {
    const found = field(child, key)
    if (found !== undefined) return found
  }
  return undefined
}

// Says what place_order's result told it, so a test can see what reached the agent.
function orderReply(restaurant, result) {
  let parsed
  try {
    parsed = JSON.parse(result ?? '')
  } catch {
    parsed = undefined
  }

  const status = field(parsed, 'status')
  if (status === 'placed') return `Placed your order with ${restaurant}.`
  if (status === 'wallet-short') return `I couldn't place your order with ${restaurant}: your wallet is short by ${field(parsed, 'shortfall')} kobo.`
  if (status === 'card-refused') return `I couldn't place your order with ${restaurant}: Chowdeck said "${field(parsed, 'reason')}"`
  return `I couldn't place your order with ${restaurant} (${status ?? 'no result'}).`
}

// The first-session agent: saves a meal plan, then says so.
function mealPlanStep({ calls }) {
  return calls.some((call) => call.result !== undefined)
    ? stream({ type: 'text', text: AGENT_REPLY }, 'end_turn')
    : stream({ type: 'tool_use', id: 'toolu_e2e', name: 'save_meal_plan', input: PLAN }, 'tool_use')
}

// What the fake Chowdeck refuses, by payment method: set per test through the control server. The
// shortfall differs from the wallet total, so a test can tell Chowdeck's shortfall from the order's total.
const REFUSALS = {
  'wallet-short': { ...WALLET_SHORT, data: { ...WALLET_SHORT.data, shortfall: WALLET_SHORTFALL } },
  'card-refused': CARD_REFUSED,
}
let scenario = { prepare: {}, confirm: {} }
const checkoutMethods = new Map()
// The payment method each confirmed checkout was prepared with, in order: what Chowdeck charged.
let confirmedMethods = []
let ordersPlaced = 0

function installOrderTools() {
  fakeChowdeck.tools.prepare_checkout = (args) => {
    const method = args.payment_method === 'card' ? 'card' : 'wallet'
    const refusal = scenario.prepare[method]
    if (refusal) return refused(REFUSALS[refusal])

    const checkout = preparedCheckout(args)
    checkoutMethods.set(checkout.data.checkout_id, method)
    return json(checkout)
  }

  fakeChowdeck.tools.confirm_checkout = (args) => {
    const method = checkoutMethods.get(args.checkout_id) ?? 'unknown-checkout'
    const refusal = scenario.confirm[method]
    if (refusal) return refused(REFUSALS[refusal])

    confirmedMethods.push(method)

    // Chowdeck order ids are unique: one per confirmed checkout.
    ordersPlaced += 1
    return json({ ...CONFIRMED, data: { ...CONFIRMED.data, order_id: CONFIRMED.data.order_id + ordersPlaced } })
  }

  fakeChowdeck.tools.get_order_status = (args) => {
    const status = orderStatus('preparing')
    return json({ ...status, data: { ...status.data, id: args.order_id ?? status.data.id } })
  }
}

installOrderTools()
mkdirSync(OUTBOX_DIR, { recursive: true })

const server = setupServer(
  http.post('https://api.anthropic.com/v1/messages', async ({ request }) => {
    const turn = currentTurn(await request.json())
    return /\border\b/i.test(turn.userText) ? orderingStep(turn) : mealPlanStep(turn)
  }),
  http.post('https://api.resend.com/emails', async ({ request }) => {
    const email = await request.json()
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    writeFileSync(join(OUTBOX_DIR, `${id}.json`), JSON.stringify(email))
    return HttpResponse.json({ id })
  }),
  ...fakeChowdeck.handlers,
)

server.listen({ onUnhandledRequest: 'bypass' })

// The tests' handle on the fakes.
async function readJson(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : {}
}

const routes = {
  // A clean Chowdeck for the next test.
  'POST /chowdeck/reset': () => {
    fakeChowdeck.reset()
    installOrderTools()
    scenario = { prepare: {}, confirm: {} }
    confirmedMethods = []
    return {}
  },
  // Which payment methods Chowdeck refuses, at prepare or at confirm, and why.
  'PUT /chowdeck/scenario': (body) => {
    scenario = { prepare: body.prepare ?? {}, confirm: body.confirm ?? {} }
    return scenario
  },
  // The user signs in on Chowdeck and approves: the code and state to send back.
  'POST /chowdeck/approve': (body) => fakeChowdeck.approve(body.url),
  'GET /chowdeck/tool-calls': () => fakeChowdeck.toolCalls,
  // How each order Chowdeck placed was paid for.
  'GET /chowdeck/confirmed-methods': () => confirmedMethods,
}

createServer(async (request, response) => {
  const route = routes[`${request.method} ${request.url}`]
  try {
    const result = route ? await route(await readJson(request)) : null
    response.writeHead(route ? 200 : 404, { 'content-type': 'application/json' })
    response.end(JSON.stringify(result))
  } catch (error) {
    response.writeHead(500, { 'content-type': 'application/json' })
    response.end(JSON.stringify({ error: String(error) }))
  }
}).listen(FAKE_CONTROL_PORT, '127.0.0.1')
