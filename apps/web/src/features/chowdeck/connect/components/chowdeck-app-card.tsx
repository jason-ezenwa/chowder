import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { ListRow, ListRowContent, ListRowDescription, ListRowIcon, ListRowTitle } from '@/components/ui/list'
import { Skeleton } from '@/components/ui/skeleton'
import { PATHS } from '@/lib/auth/auth.constants'
import { cn } from '@/lib/utils'
import { ChowdeckMark } from '../../components/chowdeck-mark'
import { connectPath } from '../../chowdeck.utils'
import { useConnection } from '../../hooks/use-connection'
import { APP_CARD_ACCESS, APP_CARD_STATUS } from '../connect.constants'
import { useDisconnect } from '../hooks/use-disconnect'

// Chowdeck on Connected apps: its status, what it's used for, and the way to connect or disconnect.
export function ChowdeckAppCard() {
  const { data: connection } = useConnection()
  const { mutate: disconnect, isPending: disconnecting } = useDisconnect()
  const status = connection ? APP_CARD_STATUS[connection.status] : null

  return (
    <section aria-labelledby="chowdeck-app-title" className="surface rounded-2xl p-5">
      <div className="flex items-center gap-3">
        <ChowdeckMark />
        <span className="flex flex-1 flex-col">
          <span id="chowdeck-app-title" className="text-doc-title">
            Chowdeck
          </span>
          {status ? (
            <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <span aria-hidden="true" className={cn('size-2 rounded-full', status.dot)} />
              {status.label}
            </span>
          ) : (
            <Skeleton className="mt-1 h-4 w-24" />
          )}
        </span>
      </div>
      <div className="mt-3">
        {APP_CARD_ACCESS.map(({ title, description, icon: Icon }) => (
          <ListRow key={title}>
            <ListRowIcon>
              <Icon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>{title}</ListRowTitle>
              <ListRowDescription>{description}</ListRowDescription>
            </ListRowContent>
          </ListRow>
        ))}
      </div>
      {status ? (
        <div className="mt-3 flex items-center gap-2">
          {status.action ? (
            <Button asChild variant="primary">
              <Link to={connectPath(PATHS.connectedApps)}>{status.action}</Link>
            </Button>
          ) : (
            <Button type="button" variant="destructive" loading={disconnecting} onClick={() => disconnect()}>
              Disconnect
            </Button>
          )}
        </div>
      ) : null}
    </section>
  )
}
