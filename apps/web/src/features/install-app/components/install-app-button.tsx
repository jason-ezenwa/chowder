import { APP_CONFIG } from '@chowder/contracts'
import { Button } from '@/components/ui/button'
import { InstallApp } from './install-app'

// The landing hero's second action, under Get started.
export function InstallAppButton() {
  return (
    <InstallApp>
      <Button variant="surface" size="lg" className="w-full">
        Install {APP_CONFIG.name}
      </Button>
    </InstallApp>
  )
}
