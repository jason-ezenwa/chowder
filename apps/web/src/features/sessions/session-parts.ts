import {
  isDocumentKind,
  isOneOf,
  recommendMealsInputSchema,
  showChowdeckConnectInputSchema,
  TOOL_ICONS,
  type DocumentKind,
  type SavedDocumentRef,
  type SessionMessage,
} from '@chowder/contracts'
import { isTextUIPart, isToolUIPart, type UIMessage } from 'ai'
import { CARD_TOOL_PARTS, FALLBACK_TOOL_STEP, RUNNING_STATES, TOOL_ICON_COMPONENTS, UNFINISHED_STEP_NOTE } from './sessions.constants'
import type { CardBlock, DocumentAnnouncement, MessageBlock, Part, SavedMealPlan, ToolPart, ToolStep } from './sessions.types'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Claude's compaction summary is kept for the model, never drawn.
function isCompaction(part: Part): boolean {
  return isTextUIPart(part) && part.providerMetadata?.anthropic?.type === 'compaction'
}

function displayFor(metadata: ToolPart['toolMetadata']) {
  const { icon, active, done, failed } = metadata ?? {}

  if (!isOneOf(TOOL_ICONS, icon) || typeof active !== 'string' || typeof done !== 'string' || typeof failed !== 'string') {
    return FALLBACK_TOOL_STEP
  }

  return { icon: TOOL_ICON_COMPONENTS[icon], active, done, failed }
}

// Drawn only from the tool's metadata, else the gear. An `ok: false` output shows the failed
// text; only a step that errored or was cut off shows as unfinished.
export function toolStepFor(part: ToolPart, live: boolean): ToolStep {
  const started = RUNNING_STATES.has(part.state)
  const running = started && live
  const unfinished = (started && !live) || part.state === 'output-error' || part.state === 'output-denied'
  const { icon, active, done, failed } = displayFor(part.toolMetadata)
  const output: unknown = part.state === 'output-available' ? part.output : undefined
  const refused = isRecord(output) && output.ok === false
  const note = isRecord(output) && typeof output.note === 'string' ? output.note : null

  return {
    id: part.toolCallId,
    icon,
    label: running || unfinished ? active : refused ? failed : done,
    note: unfinished ? UNFINISHED_STEP_NOTE : note,
    running,
    unfinished,
  }
}

// `save_meal_plan`'s plan, from an `ok: true` output only.
function savedPlanFrom(output: unknown): SavedMealPlan | null {
  if (!isRecord(output) || output.ok !== true || !isRecord(output.plan)) return null

  const { weekOf, total } = output.plan
  return typeof weekOf === 'string' && typeof total === 'number' ? { weekOf, total } : null
}

// The card a tool part draws once its input has arrived, or once it has finished for a saved document.
function cardFrom(part: ToolPart, key: string): CardBlock | null {
  if (part.type === CARD_TOOL_PARTS.recommendMeals && part.state !== 'input-streaming') {
    const input = recommendMealsInputSchema.safeParse(part.input)
    return input.success ? { kind: 'recommendation', key, meals: input.data.meals } : null
  }

  if (part.type === CARD_TOOL_PARTS.showChowdeckConnect && part.state !== 'input-streaming') {
    const input = showChowdeckConnectInputSchema.safeParse(part.input)
    return input.success ? { kind: 'chowdeck-connect', key, reason: input.data.reason } : null
  }

  if (part.type === CARD_TOOL_PARTS.saveMealPlan && part.state === 'output-available') {
    const plan = savedPlanFrom(part.output)
    return plan ? { kind: 'meal-plan-saved', key, plan } : null
  }

  return null
}

// Text parts become messages; consecutive tool calls share one list of steps, followed by the cards they
// left in the order written, documents saved in a row sharing one. Reasoning is left out. `live`: streaming.
export function messageBlocks(message: UIMessage, live = false): MessageBlock[] {
  const blocks: MessageBlock[] = []
  let cards: CardBlock[] = []

  const flushCards = () => {
    blocks.push(...cards)
    cards = []
  }

  message.parts.forEach((part, index) => {
    if (isTextUIPart(part)) {
      if (!isCompaction(part) && part.text.trim()) {
        flushCards()
        blocks.push({ kind: 'text', key: `${message.id}-${index}`, text: part.text })
      }

      return
    }

    if (!isToolUIPart(part)) return

    const last = blocks.at(-1)
    const step = toolStepFor(part, live)

    if (last?.kind === 'steps') last.steps.push(step)
    else blocks.push({ kind: 'steps', key: `${message.id}-${index}`, steps: [step] })

    const document = documentFrom(part)
    const lastCard = cards.at(-1)

    if (document) {
      const announcement = { ...document, messageId: message.id }

      if (lastCard?.kind === 'documents') lastCard.documents.push(announcement)
      else cards.push({ kind: 'documents', key: `${message.id}-${index}-documents`, documents: [announcement] })
    }

    const card = cardFrom(part, `${message.id}-${index}-card`)
    if (card) cards.push(card)
  })

  flushCards()
  return blocks
}

// A live reply with nothing moving on screen: no text arriving and no step running, as while
// the agent thinks before its first words or between steps.
export function replyIsThinking(message: UIMessage, live: boolean): boolean {
  if (!live) return false
  const last = message.parts.findLast((part) => isTextUIPart(part) || isToolUIPart(part))
  if (!last) return true
  if (isTextUIPart(last)) return last.state !== 'streaming' || isCompaction(last) || !last.text.trim()
  return !RUNNING_STATES.has(last.state)
}

// Any tool output carrying a `document` announces a saved document, whatever the tool.
export function documentFrom(part: Part): SavedDocumentRef | null {
  if (!isToolUIPart(part) || part.state !== 'output-available') return null

  const output: unknown = part.output
  if (!isRecord(output) || !isRecord(output.document)) return null

  const { kind, id, name } = output.document
  if (!isDocumentKind(kind) || typeof id !== 'string' || typeof name !== 'string') return null
  return { kind, id, name }
}

function messageDocuments(message: UIMessage): DocumentAnnouncement[] {
  return message.parts.flatMap((part) => {
    const document = documentFrom(part)
    return document ? [{ ...document, messageId: message.id }] : []
  })
}

// The newest document of each kind, which is what each panel tab shows.
export function latestDocuments(messages: UIMessage[]): Partial<Record<DocumentKind, DocumentAnnouncement>> {
  const latest: Partial<Record<DocumentKind, DocumentAnnouncement>> = {}

  for (const message of messages) {
    for (const document of messageDocuments(message)) latest[document.kind] = document
  }

  return latest
}

export function messageText(message: UIMessage): string {
  return message.parts
    .filter(isTextUIPart)
    .map((part) => part.text)
    .join('')
}

// For each message, the text of the user's message it answers: the last one before it. One pass, since
// the thread re-renders on every streamed chunk.
export function answeredTexts(messages: UIMessage[]): (string | undefined)[] {
  let asked: string | undefined

  return messages.map((message) => {
    const answering = asked
    if (message.role === 'user') asked = messageText(message)
    return answering
  })
}

// What's shown before the latest page's first message, then the page; the page alone if it starts past
// everything shown. Null while the page is behind what's shown, such as before a streamed reply is saved.
export function withLatestPage(shown: UIMessage[], page: UIMessage[]): UIMessage[] | null {
  const [first] = page
  if (!first) return shown.length > 0 ? null : []

  const start = shown.findIndex((message) => message.id === first.id)
  if (start === -1) return page

  const messages = [...shown.slice(0, start), ...page]
  return messages.length < shown.length ? null : messages
}

// The stored messages are AI SDK UI messages; the contracts type them loosely.
export function asUIMessages(messages: SessionMessage[]): UIMessage[] {
  return messages as UIMessage[]
}
