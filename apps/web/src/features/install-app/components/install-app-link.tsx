import { DeviceMobileIcon } from '@phosphor-icons/react/dist/csr/DeviceMobile'
import { List, ListRow, ListRowContent, ListRowDescription, ListRowIcon, ListRowTitle } from '@/components/ui/list'
import { useInstallApp } from '../hooks/use-install-app'
import { InstallGuideSheet } from './install-guide-sheet'

// The profile hub's row for installing Chowder. Hidden once it's installed, and where it can't be.
export function InstallAppLink() {
  const { available, guide, guideOpen, setGuideOpen, startInstall } = useInstallApp()

  if (!available) return null

  return (
    <>
      <List>
        <ListRow asChild>
          <button type="button" className="text-left" onClick={startInstall}>
            <ListRowIcon>
              <DeviceMobileIcon />
            </ListRowIcon>
            <ListRowContent>
              <ListRowTitle>Install Chowder</ListRowTitle>
              <ListRowDescription>Open it like any other app</ListRowDescription>
            </ListRowContent>
          </button>
        </ListRow>
      </List>
      {guide && <InstallGuideSheet guide={guide} open={guideOpen} onOpenChange={setGuideOpen} />}
    </>
  )
}
