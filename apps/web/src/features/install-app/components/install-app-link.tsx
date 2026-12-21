import { DeviceMobileIcon } from '@phosphor-icons/react/dist/csr/DeviceMobile'
import { APP_CONFIG } from '@chowder/contracts'
import { List, ListRow, ListRowContent, ListRowDescription, ListRowIcon, ListRowTitle } from '@/components/ui/list'
import { InstallApp } from './install-app'

// The profile hub's row for installing Chowder. The row's click bubbles up to the group, which starts the install.
export function InstallAppLink() {
  return (
    <InstallApp>
      <List>
        <ListRow asChild>
          <button type="button" className="text-left">
            <ListRowIcon>
              <DeviceMobileIcon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>Install {APP_CONFIG.name}</ListRowTitle>
              <ListRowDescription>Open it like any other app</ListRowDescription>
            </ListRowContent>
          </button>
        </ListRow>
      </List>
    </InstallApp>
  )
}
