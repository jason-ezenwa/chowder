import { SESSION_LIMITS, type UsageCount } from '@chowder/contracts'
import { useEffect, useRef } from 'react'
import {
  Composer,
  ComposerActions,
  ComposerDictate,
  ComposerForm,
  ComposerInput,
  ComposerNotice,
  ComposerSubmit,
} from '@/components/session/composer'
import { formatResetDate } from '../../session-format'
import type { SessionComposerState } from '../chat.types'

// Stop replaces Send while a reply is written. Closed once the month's messages are used up, saying
// when more come. `focus`: opens focused with the cursor after the draft, ready to type.
export function SessionComposer({
  state,
  limit,
  draft,
  focus = false,
  placeholder,
  onSend,
  onStop,
}: {
  state: SessionComposerState
  limit: UsageCount | null
  draft?: string
  focus?: boolean
  placeholder: string
  onSend: (text: string) => void
  onStop: () => void
}) {
  const input = useRef<HTMLTextAreaElement>(null)
  const focusOnOpen = useRef(focus)

  useEffect(() => {
    const element = input.current
    if (!focusOnOpen.current || !element) return
    element.focus()
    element.setSelectionRange(element.value.length, element.value.length)
  }, [])

  return (
    <Composer status={state === 'limit' ? 'closed' : state} draft={draft} onSend={onSend} onStop={onStop}>
      {state === 'limit' && limit ? (
        <ComposerNotice role="status">
          You've used all {limit.limit} messages this month. More on {formatResetDate(limit.resetsAt)}.
        </ComposerNotice>
      ) : null}
      <ComposerForm>
        <ComposerInput ref={input} label="Message" maxLength={SESSION_LIMITS.turnMessageMaxLength} placeholder={placeholder} />
        <ComposerActions>
          <ComposerDictate />
          <ComposerSubmit />
        </ComposerActions>
      </ComposerForm>
    </Composer>
  )
}
