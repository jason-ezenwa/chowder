import { SESSION_LIMITS } from '@chowder/contracts'
import { Link } from 'react-router'
import {
  Composer,
  ComposerActions,
  ComposerDictate,
  ComposerForm,
  ComposerInput,
  ComposerNotice,
  ComposerSubmit,
} from '@/components/session/composer'
import { PATHS } from '@/lib/auth/auth.constants'
import type { SessionComposerState } from '../chat.types'

// Stop replaces Send while a reply is written. Closed when archived or at the message limit, saying why.
export function SessionComposer({
  state,
  messageLimit,
  draft,
  onSend,
  onStop,
}: {
  state: SessionComposerState
  messageLimit: number
  draft?: string
  onSend: (text: string) => void
  onStop: () => void
}) {
  const status = state === 'archived' || state === 'limit' ? 'closed' : state

  return (
    <Composer status={status} draft={draft} onSend={onSend} onStop={onStop}>
      {state === 'archived' ? (
        <ComposerNotice>This session is archived. Unarchive it from the menu to keep working.</ComposerNotice>
      ) : null}
      {state === 'limit' ? (
        <ComposerNotice>
          This session has used its {messageLimit} messages.{' '}
          <Link to={PATHS.home} className="text-foreground underline underline-offset-3">
            Start a new session
          </Link>{' '}
          to keep going.
        </ComposerNotice>
      ) : null}
      <ComposerForm>
        <ComposerInput label="Message" maxLength={SESSION_LIMITS.turnMessageMaxLength} placeholder="Reply" />
        <ComposerActions>
          <ComposerDictate />
          <ComposerSubmit />
        </ComposerActions>
      </ComposerForm>
    </Composer>
  )
}
