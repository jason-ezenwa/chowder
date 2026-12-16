import { useNavigate } from 'react-router'
import { authClient } from '@/lib/auth-client'
import { PATHS } from '@/lib/auth/auth.constants'
import { queryClient } from '@/lib/query-client'

// Signs the user out and forgets everything cached for them.
export function useSignOut() {
  const navigate = useNavigate()

  return async function signOut() {
    await authClient.signOut()
    queryClient.clear()
    navigate(PATHS.signIn)
  }
}
