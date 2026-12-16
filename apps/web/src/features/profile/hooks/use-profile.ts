import { useQuery } from '@tanstack/react-query'
import { profileQueryOptions } from '@/lib/profile/profile-api'
import { PROFILE_STALE_TIME_MS } from '@/lib/profile/profile.constants'

// The Profile page reuses the profile the gate just fetched; an edit there writes the cache at once.
export function useProfile() {
  return useQuery({ ...profileQueryOptions, staleTime: PROFILE_STALE_TIME_MS })
}
