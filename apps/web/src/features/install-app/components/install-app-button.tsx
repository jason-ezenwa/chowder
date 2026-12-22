import { APP_CONFIG } from '@chowder/contracts'
import { Button } from '@/components/ui/button'
import { InstallApp } from './install-app'

// The landing hero's second action, beside Get started.
export function InstallAppButton() {
  return (
    <InstallApp>
      {/* The usual hairline disappears on the mist ground, so this outline is a full pixel in a darker ink. */}
      <Button variant="secondary" size="lg" className="w-full border-[1px] border-foreground/50">
        Install {APP_CONFIG.name}
      </Button>
    </InstallApp>
  )
}
