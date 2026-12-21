import { AccountHeader } from '@/features/profile/components/account-header'
import { ProfileLinks } from '@/features/profile/components/profile-links'

// The profile hub: who is signed in, their preferences, Chowdeck and sign out.
export function ProfilePage() {
  return (
    <>
      {/* The space above the account, pinned and opaque so iOS doesn't blur the page in the installed app, as in PageHeader. */}
      <div aria-hidden="true" className="sticky top-0 z-10 h-10 shrink-0 bg-background" />
      <div className="flex flex-col gap-4 px-4">
        <h1 className="sr-only">Profile</h1>
        <AccountHeader />
        <ProfileLinks />
      </div>
    </>
  )
}
