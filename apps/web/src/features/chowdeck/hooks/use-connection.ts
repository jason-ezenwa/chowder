import { useQuery } from '@tanstack/react-query'
import { connectionQueryOptions } from '../chowdeck-api'

export function useConnection() {
  return useQuery(connectionQueryOptions)
}
