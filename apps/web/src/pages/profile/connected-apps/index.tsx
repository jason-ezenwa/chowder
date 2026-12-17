import { APP_CONFIG } from '@chowder/contracts'
import { PageHeader } from '@/components/app-frame/page-header'
import { ChowdeckAppCard } from '@/features/chowdeck/connect/components/chowdeck-app-card'
import { PATHS } from '@/lib/auth/auth.constants'

export function ConnectedAppsPage() {
  return (
    <>
      <PageHeader title="Connected apps" back={PATHS.profile} />
      <div className="flex flex-col gap-4 px-4 pt-6">
        <ChowdeckAppCard />
        <p className="px-2 text-caption text-muted-foreground">
          More delivery services will show up here as {APP_CONFIG.name} adds them.
        </p>
      </div>
    </>
  )
}
