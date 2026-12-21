import { Button } from '@/components/ui/button'
import { useInstallApp } from '../hooks/use-install-app'
import { InstallGuideSheet } from './install-guide-sheet'

// The landing header's Install button. Hidden once Chowder is installed, and where it can't be.
export function InstallAppButton() {
  const { available, guide, guideOpen, setGuideOpen, startInstall } = useInstallApp()

  if (!available) return null

  return (
    <>
      <Button variant="ghost" size="touch" onClick={startInstall}>
        Install app
      </Button>
      {guide && <InstallGuideSheet guide={guide} open={guideOpen} onOpenChange={setGuideOpen} />}
    </>
  )
}
