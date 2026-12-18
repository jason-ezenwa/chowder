import { useQuery } from '@tanstack/react-query'
import { hasSession } from '@/lib/auth/session-loaders'

// Asked after the page renders, so a sleeping API never holds it back. Until it answers, or if it can't,
// the visitor is treated as signed out.
export function useSignedIn(): boolean {
  const { data } = useQuery({ queryKey: ['landing', 'signed-in'], queryFn: hasSession, retry: false })
  return data ?? false
}
