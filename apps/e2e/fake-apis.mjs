// Preloaded into the server process, so the stack runs with no real keys.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { AGENT_REPLY, PLAN, OUTBOX_DIR } from './e2e.constants.mjs'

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

function hasToolResult(body) {
  return body.messages.some((message) => Array.isArray(message.content) && message.content.some((part) => part.type === 'tool_result'))
}

mkdirSync(OUTBOX_DIR, { recursive: true })

const server = setupServer(
  http.post('https://api.anthropic.com/v1/messages', async ({ request }) => {
    const body = await request.json()
    return hasToolResult(body)
      ? stream({ type: 'text', text: AGENT_REPLY }, 'end_turn')
      : stream({ type: 'tool_use', id: 'toolu_e2e', name: 'save_meal_plan', input: PLAN }, 'tool_use')
  }),
  http.post('https://api.resend.com/emails', async ({ request }) => {
    const email = await request.json()
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    writeFileSync(join(OUTBOX_DIR, `${id}.json`), JSON.stringify(email))
    return HttpResponse.json({ id })
  }),
)

server.listen({ onUnhandledRequest: 'bypass' })
