import { APP_CONFIG, SESSION_LIMITS, type MonthlySessionLimitError } from '@chowder/contracts'
import { ClockCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ClockCounterClockwise'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  Composer,
  ComposerActions,
  ComposerDictate,
  ComposerForm,
  ComposerInput,
  ComposerNotice,
  ComposerSubmit,
} from '@/components/session/composer'
import { Button } from '@/components/ui/button'
import { useFirstName } from '@/hooks/use-first-name'
import { ApiError } from '@/lib/api/api-fetch'
import { PATHS, sessionPath } from '@/lib/auth/auth.constants'
import type { SessionPageState } from '../../chat/chat.types'
import { useCreateSession } from '../../hooks/use-sessions'
import { formatResetDate } from '../../session-format'
import { START_CHAT_FAILED } from '../../sessions.constants'
import { CHAT_SUGGESTIONS } from '../start.constants'
import { greeting } from '../start.utils'

function startError(error: unknown): string {
  if (!(error instanceof ApiError) || error.code !== 'monthly-session-limit') return START_CHAT_FAILED

  const body: Partial<Record<keyof MonthlySessionLimitError, unknown>> = error.body ?? {}
  const limit = typeof body.limit === 'number' ? body.limit : SESSION_LIMITS.sessionsPerMonth
  const resetsAt = typeof body.resetsAt === 'string' ? body.resetsAt : null

  return `You've used all ${limit} chats this month.${resetsAt ? ` More on ${formatResetDate(resetsAt)}.` : ''}`
}

// The chat before its first message: a greeting, a few things to ask, and the composer.
// Sending starts a chat and opens it to answer.
export function StartChat() {
  const navigate = useNavigate()
  const firstName = useFirstName()
  const createSession = useCreateSession()

  // A message the server refused, put back in the composer to send again.
  const [draft, setDraft] = useState({ text: '', key: 0 })
  // The time the screen opened, which picks the greeting.
  const [openedAt] = useState(() => new Date())

  function start(message: string) {
    if (createSession.isPending) return

    createSession.mutate(
      { message },
      {
        onSuccess: ({ id }) => navigate(sessionPath(id), { state: { startTurn: true } satisfies SessionPageState }),
        onError: () => setDraft((current) => ({ text: message, key: current.key + 1 })),
      },
    )
  }

  return (
    <div className="flex flex-1 flex-col px-4 pt-3 pb-5">
      <div className="flex justify-end">
        <Button asChild variant="surface" size="icon-touch">
          <Link to={PATHS.sessions} aria-label="Past chats">
            <ClockCounterClockwiseIcon aria-hidden="true" />
          </Link>
        </Button>
      </div>
      <section aria-labelledby="start-chat-title" className="flex flex-1 flex-col justify-end px-2 pt-8 pb-4">
        <p className="text-reading text-muted-foreground">{greeting(openedAt, firstName)}</p>
        <h1 id="start-chat-title" className="mt-1 text-headline">
          What are you in the mood for?
        </h1>
        <ul aria-label="Suggestions" className="mt-6 flex flex-col items-start gap-2">
          {CHAT_SUGGESTIONS.map(({ icon: Icon, message }) => (
            <li key={message}>
              <Button variant="suggestion" size="pill" disabled={createSession.isPending} onClick={() => start(message)}>
                <Icon aria-hidden="true" />
                {message}
              </Button>
            </li>
          ))}
        </ul>
      </section>
      <Composer
        key={draft.key}
        draft={draft.text}
        status={createSession.isPending ? 'busy' : 'open'}
        onSend={start}
        onStop={() => {}}
      >
        {createSession.isError ? <ComposerNotice role="alert">{startError(createSession.error)}</ComposerNotice> : null}
        <ComposerForm>
          <ComposerInput
            label="Message"
            maxLength={SESSION_LIMITS.turnMessageMaxLength}
            placeholder={`Message ${APP_CONFIG.agent.name}`}
          />
          <ComposerActions>
            <ComposerDictate />
            <ComposerSubmit />
          </ComposerActions>
        </ComposerForm>
      </Composer>
    </div>
  )
}
