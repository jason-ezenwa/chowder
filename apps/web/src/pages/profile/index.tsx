import { AccountHeader } from '@/features/profile/components/account-header'
import { ProfileLinks } from '@/features/profile/components/profile-links'

// The profile hub: who is signed in, their preferences, Chowdeck and sign out.
export function ProfilePage() {
  return (
    <div className="flex flex-col gap-4 px-4 pt-10">
      <h1 className="sr-only">Profile</h1>
      <AccountHeader />
      <ProfileLinks />
    </div>
  )
}
