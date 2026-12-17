import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { disconnect } from '../../chowdeck-api'
import { CHOWDECK_QUERY_KEYS } from '../../chowdeck.constants'
import { DISCONNECT_FAILED_MESSAGE } from '../connect.constants'

export function useDisconnect() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: disconnect,
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: CHOWDECK_QUERY_KEYS.addresses })
      return queryClient.invalidateQueries({ queryKey: CHOWDECK_QUERY_KEYS.connection })
    },
    onError: () => toast.error(DISCONNECT_FAILED_MESSAGE),
  })
}
