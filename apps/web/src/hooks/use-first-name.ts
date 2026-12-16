import { firstNameOf } from '@chowder/contracts'
import { useCurrentUser } from './use-current-user'

// The first name given at sign-up, or undefined while the account loads.
export function useFirstName(): string | undefined {
  const { data: user } = useCurrentUser()
  return user ? firstNameOf(user.name) || undefined : undefined
}
