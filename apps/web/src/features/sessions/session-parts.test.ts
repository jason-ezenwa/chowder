import type { UIMessage } from 'ai'
import { describe, expect, it } from 'vitest'
import { answeredTexts, latestDocuments, messageBlocks, replyIsThinking, toolStepFor, withLatestPage } from './session-parts'

type ToolPart = Parameters<typeof toolStepFor>[0]

function toolPart(toolCallId: string, output: unknown, state = 'output-available') {
  return { type: 'tool-save', toolCallId, state, input: {}, output } as unknown as UIMessage['parts'][number]
}

function assistant(id: string, parts: UIMessage['parts']): UIMessage {
  return { id, role: 'assistant', parts }
}

describe('latestDocuments', () => {
  it('keeps the newest document of each kind and ignores outputs without a valid document', () => {
    const messages = [
      assistant('a', [
        toolPart('1', { document: { kind: 'note', id: 'note-1', name: 'First' } }),
      ]),
      assistant('b', [
        toolPart('3', { document: { kind: 'note', id: 'note-2', name: 'Second' } }),
        toolPart('4', { document: { kind: 'unknown', id: 'x', name: 'Nope' } }),
        toolPart('5', { ok: false }),
        toolPart('6', undefined, 'input-available'),
      ]),
    ]

    const latest = latestDocuments(messages)

    expect(latest.note).toMatchObject({ id: 'note-2', messageId: 'b' })
  })
})

describe('messageBlocks', () => {
  it('groups consecutive tool calls, skips reasoning and hides compaction', () => {
    const blocks = messageBlocks(
      assistant('m', [
        { type: 'step-start' },
        toolPart('1', {}),
        { type: 'reasoning', text: 'thinking' },
        toolPart('2', {}, 'input-streaming'),
        { type: 'text', text: 'Summary of earlier turns', providerMetadata: { anthropic: { type: 'compaction' } } },
        { type: 'text', text: 'Here it is.' },
        toolPart('3', {}),
      ]),
      true,
    )

    expect(blocks.map((block) => (block.kind === 'text' ? block.text : block.kind === 'steps' ? block.steps.map((step) => step.running) : block.kind))).toEqual([
      [false, true],
      'Here it is.',
      [false],
    ])
  })
})

describe('toolStepFor', () => {
  const metadata = { icon: 'note', active: 'Saving a note', done: 'Saved a note', failed: "Couldn't save the note" }

  const step = (state: string, output: unknown = { note: 'Plan' }) =>
    toolStepFor({ ...toolPart('1', output, state), toolMetadata: metadata } as ToolPart, false)

  it('shows a finished step with its done text and note', () => {
    expect(step('output-available')).toMatchObject({ label: 'Saved a note', note: 'Plan', running: false, unfinished: false })
  })

  it('shows a refused step with its failed text and note, not as unfinished', () => {
    expect(step('output-available', { ok: false, note: 'Too long to save' })).toMatchObject({
      label: "Couldn't save the note",
      note: 'Too long to save',
      unfinished: false,
    })
  })

  it('marks a step that errored, was denied or was cut off as unfinished', () => {
    for (const state of ['output-error', 'output-denied', 'input-available']) {
      expect(step(state)).toMatchObject({ label: 'Saving a note', note: "Didn't finish", running: false, unfinished: true })
    }
  })
})

describe('withLatestPage', () => {
  const user = (id: string): UIMessage => ({ id, role: 'user', parts: [{ type: 'text', text: id }] })
  const ids = (messages: UIMessage[] | null) => messages?.map((message) => message.id)

  it('keeps what is shown before the page, then takes the page from its first message on', () => {
    const shown = [user('a'), user('b'), assistant('c', [])]
    const page = [user('b'), assistant('c', [{ type: 'text', text: 'Saved' }]), user('d')]

    expect(ids(withLatestPage(shown, page))).toEqual(['a', 'b', 'c', 'd'])
  })

  it('is null while the page is behind what is shown, such as before a streamed reply is saved', () => {
    expect(withLatestPage([user('a'), assistant('b', [])], [user('a')])).toBeNull()
    expect(withLatestPage([user('a')], [])).toBeNull()
  })

  it('takes the page alone when it starts past everything shown', () => {
    expect(ids(withLatestPage([user('a'), user('b')], [user('x'), user('y')]))).toEqual(['x', 'y'])
    expect(ids(withLatestPage([], [user('x')]))).toEqual(['x'])
  })
})

describe('messageBlocks documents', () => {
  it('puts the documents a run of steps saved right after it, before the text written later', () => {
    const blocks = messageBlocks(
      assistant('m', [
        toolPart('1', { document: { kind: 'note', id: 'note-1', name: 'Plan' } }),
        toolPart('2', { document: { kind: 'note', id: 'note-2', name: 'Ideas' } }),
        { type: 'text', text: 'Both are ready.' },
      ]),
    )

    expect(blocks.map((block) => block.kind)).toEqual(['steps', 'documents', 'text'])
    expect(blocks[1]).toMatchObject({ documents: [{ id: 'note-1', messageId: 'm' }, { id: 'note-2', messageId: 'm' }] })
  })
})

describe('replyIsThinking', () => {
  const saved = toolPart('1', { document: { kind: 'note', id: 'note-1', name: 'Plan' } })

  it('is true for a live reply whose last step has finished and whose next words have not started', () => {
    expect(replyIsThinking(assistant('m', []), true)).toBe(true)
    expect(replyIsThinking(assistant('m', [saved, { type: 'reasoning', text: 'next' }]), true)).toBe(true)
    expect(replyIsThinking(assistant('m', [{ type: 'text', text: 'Done.', state: 'done' }]), true)).toBe(true)
  })

  it('is false while text streams, a step runs, or the reply has ended', () => {
    expect(replyIsThinking(assistant('m', [saved, { type: 'text', text: 'Here', state: 'streaming' }]), true)).toBe(false)
    expect(replyIsThinking(assistant('m', [toolPart('2', {}, 'input-available')]), true)).toBe(false)
    expect(replyIsThinking(assistant('m', [saved]), false)).toBe(false)
  })
})

describe('messageBlocks cards', () => {
  const meal = { title: 'Jollof bowl', restaurant: 'Ember & Leaf', price: 420000, vendorId: 1, itemId: 2 }

  const part = (type: string, toolCallId: string, state: string, input: unknown, output?: unknown) =>
    ({ type, toolCallId, state, input, output }) as unknown as UIMessage['parts'][number]

  it('draws the recommended meals from the tool input once it has arrived, after the steps and before later text', () => {
    const blocks = messageBlocks(
      assistant('m', [
        part('tool-recommend_meals', '1', 'input-available', { meals: [meal] }),
        { type: 'text', text: 'Which one?' },
      ]),
    )

    expect(blocks.map((block) => block.kind)).toEqual(['steps', 'recommendation', 'text'])
    expect(blocks[1]).toMatchObject({ meals: [meal] })
  })

  it('draws no card while the meals are still streaming in', () => {
    const blocks = messageBlocks(assistant('m', [part('tool-recommend_meals', '1', 'input-streaming', { meals: [{ title: 'Jol' }] })]), true)

    expect(blocks.map((block) => block.kind)).toEqual(['steps'])
  })

  it('draws the connect card with the reason the agent gave', () => {
    const blocks = messageBlocks(assistant('m', [part('tool-show_chowdeck_connect', '1', 'output-available', { reason: 'reconnect' }, { ok: true })]))

    expect(blocks[1]).toMatchObject({ kind: 'chowdeck-connect', reason: 'reconnect' })
  })

  it('draws the saved plan once save_meal_plan succeeds, and nothing when it fails', () => {
    const plan = { weekOf: '2026-12-14', total: 2500000 }

    const blocks = messageBlocks(
      assistant('m', [
        part('tool-save_meal_plan', '1', 'output-available', {}, { ok: false, note: 'Not saved' }),
        part('tool-save_meal_plan', '2', 'output-available', {}, { ok: true, plan }),
      ]),
    )

    expect(blocks.map((block) => block.kind)).toEqual(['steps', 'meal-plan-saved'])
    expect(blocks[1]).toMatchObject({ plan })
  })
})

describe('answeredTexts', () => {
  const user = (id: string, text: string): UIMessage => ({ id, role: 'user', parts: [{ type: 'text', text }] })

  it('is the text of the last user message before each reply', () => {
    const messages = [user('a', 'Hi'), assistant('b', []), user('c', 'Lunch under 5k'), assistant('d', [])]

    expect(answeredTexts(messages)[1]).toBe('Hi')
    expect(answeredTexts(messages)[3]).toBe('Lunch under 5k')
  })

  it('is undefined when no user message comes before it', () => {
    expect(answeredTexts([assistant('a', [])])[0]).toBeUndefined()
  })
})
