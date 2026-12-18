import { MapPinIcon } from '@phosphor-icons/react/dist/csr/MapPin'
import { PlugsConnectedIcon } from '@phosphor-icons/react/dist/csr/PlugsConnected'
import { Link } from 'react-router'
import {
  List,
  ListRow,
  ListRowCaret,
  ListRowContent,
  ListRowDescription,
  ListRowDescriptionSkeleton,
  ListRowIcon,
  ListRowTitle,
} from '@/components/ui/list'
import { PATHS } from '@/lib/auth/auth.constants'
import { CONNECTION_STATUS_LABELS, NO_DEFAULT_ADDRESS_HINTS } from '../chowdeck.constants'
import { useConnection } from '../hooks/use-connection'

// The profile hub's group for Chowdeck: the connection, then where food goes.
export function ChowdeckLinks() {
  const { data: connection, isPending } = useConnection()

  const addressHint =
    connection?.status === 'connected' ? NO_DEFAULT_ADDRESS_HINTS.connected : NO_DEFAULT_ADDRESS_HINTS.disconnected

  return (
    <List>
      <ListRow asChild>
        <Link to={PATHS.connectedApps}>
          <ListRowIcon tone="blue">
            <PlugsConnectedIcon />
          </ListRowIcon>
          <ListRowContent>
            <ListRowTitle>Connected apps</ListRowTitle>
            {connection ? (
              <ListRowDescription>Chowdeck · {CONNECTION_STATUS_LABELS[connection.status]}</ListRowDescription>
            ) : isPending ? (
              <ListRowDescriptionSkeleton />
            ) : null}
          </ListRowContent>
          <ListRowCaret />
        </Link>
      </ListRow>
      <ListRow asChild>
        <Link to={PATHS.deliveryAddresses}>
          <ListRowIcon>
            <MapPinIcon />
          </ListRowIcon>
          <ListRowContent>
            <ListRowTitle>Delivery addresses</ListRowTitle>
            {connection ? (
              <ListRowDescription className="line-clamp-2">{connection.defaultAddress?.label ?? addressHint}</ListRowDescription>
            ) : isPending ? (
              <ListRowDescriptionSkeleton />
            ) : null}
          </ListRowContent>
          <ListRowCaret />
        </Link>
      </ListRow>
    </List>
  )
}
