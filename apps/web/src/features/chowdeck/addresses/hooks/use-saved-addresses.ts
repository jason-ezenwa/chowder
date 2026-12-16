import { useQuery } from '@tanstack/react-query'
import { addressesQueryOptions } from '../../chowdeck-api'

export function useSavedAddresses() {
  return useQuery(addressesQueryOptions)
}
