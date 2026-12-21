import { Button } from '@/components/ui/button'
import { InstallApp } from './install-app'

// The landing header's Install button.
export function InstallAppButton() {
  return (
    <InstallApp>
      <Button variant="ghost" size="touch">
        Install app
      </Button>
    </InstallApp>
  )
}
