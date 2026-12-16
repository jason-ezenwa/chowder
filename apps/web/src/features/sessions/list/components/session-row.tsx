import type { SessionSummary } from '@chowder/contracts'
import { Link } from 'react-router'
import { sessionPath } from '@/lib/auth/auth.constants'
import { formatShortDate } from '../../session-format'
import { StatusBadge } from '../../components/status-badge'

// One session in a list. Phones keep the status on the right and drop the date.
export function SessionRow({ session }: { session: SessionSummary }) {
  return (
    <li className="border-t border-border-soft">
      <Link
        to={sessionPath(session.id)}
        className="flex min-h-15 items-center gap-3 px-1 hover:bg-accent md:grid md:min-h-11.5 md:grid-cols-[minmax(0,1fr)_5.5rem_3.75rem]"
      >
        <span className="min-w-0 flex-1 truncate text-ui-strong">{session.title}</span>
        <StatusBadge status={session.status} />
        <span className="hidden text-right text-label text-muted-foreground md:block">{formatShortDate(session.createdAt)}</span>
      </Link>
    </li>
  )
}
