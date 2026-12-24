import {
  isOneOf,
  placeOrderInputSchema,
  recommendedMealsSchema,
  showChowdeckConnectInputSchema,
  TOOL_ICONS,
  type SessionMessage,
} from '@chowder/contracts'
import { isTextUIPart, isToolUIPart, type UIMessage } from 'ai'
import {
  AWAITING_CONFIRMATION_LABEL,
  CARD_TOOL_PARTS,
  FALLBACK_TOOL_STEP,
  NOT_CONFIRMED_LABEL,
  RUNNING_STATES,
  TOOL_ICON_COMPONENTS,
  UNFINISHED_STEP_NOTE,
} from './sessions.constants'
import type { CardBlock, MessageBlock, Part, SavedMealPlan, ToolPart, ToolStep } from './sessions.types'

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
  const { icon, active, done, failed } = displayFor(part.toolMetadata)
  const declined = part.state === 'output-denied' || (part.state === 'approval-responded' && part.approval.approved === false)

  if (part.state === 'approval-requested' || declined) {
    const label = declined ? NOT_CONFIRMED_LABEL : AWAITING_CONFIRMATION_LABEL
    return { id: part.toolCallId, icon, label, note: null, running: false, unfinished: false }
  }

  // An approved call runs once the reply carries on.
  const started = RUNNING_STATES.has(part.state) || part.state === 'approval-responded'
  const running = started && live
  const unfinished = (started && !live) || part.state === 'output-error'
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

// The card a tool part draws once its input has arrived, or once it has finished for a saved plan.
function cardFrom(part: ToolPart, key: string): CardBlock | null {
  if (part.type === CARD_TOOL_PARTS.recommendMeals && part.state !== 'input-streaming') {
    // The output has the photos. A running call, or one from before the server added them, has only its input.
    const output = recommendedMealsSchema.safeParse(part.output)
    const shown = output.success ? output : recommendedMealsSchema.safeParse(part.input)
    return shown.success ? { kind: 'recommendation', key, meals: shown.data.meals } : null
  }

  if (part.type === CARD_TOOL_PARTS.showChowdeckConnect && part.state !== 'input-streaming') {
    const input = showChowdeckConnectInputSchema.safeParse(part.input)
    return input.success ? { kind: 'chowdeck-connect', key, reason: input.data.reason } : null
  }

  // Only while the call waits on the user: once answered, the card goes and the reply says what happened.
  if (part.type === CARD_TOOL_PARTS.placeOrder && part.state === 'approval-requested') {
    const input = placeOrderInputSchema.safeParse(part.input)
    return input.success ? { kind: 'order-confirmation', key, quoteId: input.data.quote_id, approvalId: part.approval.id } : null
  }

  if (part.type === CARD_TOOL_PARTS.saveMealPlan && part.state === 'output-available') {
    const plan = savedPlanFrom(part.output)
    return plan ? { kind: 'meal-plan-saved', key, plan } : null
  }

  return null
}

// Text parts become messages; consecutive tool calls share one list of steps, followed by the cards they
// left in the order written. Reasoning is left out. `live`: streaming.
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
