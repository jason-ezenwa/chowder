import { useMutation, useQueryClient } from '@tanstack/react-query'
import { setDefaultAddress } from '../../chowdeck-api'
import { CHOWDECK_QUERY_KEYS } from '../../chowdeck.constants'

export function useSetDefaultAddress() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: setDefaultAddress,
    onSuccess: (connection) => queryClient.setQueryData(CHOWDECK_QUERY_KEYS.connection, connection),
  })
}
