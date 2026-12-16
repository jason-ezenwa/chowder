import { PageHeader } from '@/components/app-frame/page-header'
import { PreferencesEditor } from '@/features/profile/components/preferences-editor'
import { PATHS } from '@/lib/auth/auth.constants'

export function PreferencesPage() {
  return (
    <>
      <PageHeader title="Preferences" back={PATHS.profile} />
      <div className="px-6 pt-6">
        <PreferencesEditor />
      </div>
    </>
  )
}
