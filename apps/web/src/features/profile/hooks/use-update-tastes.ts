import type { ProfileResponse, UpdateProfileRequest } from '@chowder/contracts'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { profileQueryOptions, updateProfile } from '@/lib/profile/profile-api'
import { SAVE_FAILED_MESSAGE, UPDATE_TASTES_MUTATION_KEY } from '../profile.constants'
import type { Context } from '../profile.types'

// Saves one taste change at once. The profile cache shows it straight away; a failed save puts the
// changed fields back, refetches the profile and says so in a toast.
export function useUpdateTastes() {
  const queryClient = useQueryClient()
  const { queryKey } = profileQueryOptions

  return useMutation<ProfileResponse, Error, UpdateProfileRequest, Context>({
    mutationKey: UPDATE_TASTES_MUTATION_KEY,
    // One save at a time, in the order made, so a later change can't land first.
    scope: { id: 'profile-tastes' },
    mutationFn: updateProfile,
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey })

      const previous = queryClient.getQueryData(queryKey)
      if (previous) queryClient.setQueryData(queryKey, { ...previous, ...change })
      return { previous }
    },
    onError: (_error, change, context) => {
      const before = context?.previous

      if (before) {
        // Put back only the fields this save changed, so other edits on their way stay.
        const restored = Object.fromEntries(Object.keys(change).map((field) => [field, before[field as keyof UpdateProfileRequest]]))
        queryClient.setQueryData(queryKey, (current) => (current ? { ...current, ...restored } : current))
      }

      toast.error(SAVE_FAILED_MESSAGE)
      void queryClient.invalidateQueries({ queryKey })
    },
    onSuccess: (profile) => {
      // While another edit is still saving, its optimistic value is newer than this reply.
      if (queryClient.isMutating({ mutationKey: UPDATE_TASTES_MUTATION_KEY }) <= 1) {
        queryClient.setQueryData(queryKey, profile)
      }
    },
  })
}
