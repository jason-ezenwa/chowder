import { Slot } from 'radix-ui'
import type { InstallAppProps } from '../install-app.types'
import { useInstallApp } from '../hooks/use-install-app'
import { InstallGuideSheet } from './install-guide-sheet'

// Makes its one child the install trigger, and adds the guide sheet where the browser can't install by itself.
// Nothing once Chowder is installed, or where it can't be.
export function InstallApp({ children }: InstallAppProps) {
  const { available, guide, guideOpen, setGuideOpen, startInstall } = useInstallApp()

  if (!available) return null

  return (
    <>
      <Slot.Root onClick={startInstall}>{children}</Slot.Root>
      {guide && <InstallGuideSheet guide={guide} open={guideOpen} onOpenChange={setGuideOpen} />}
    </>
  )
}
