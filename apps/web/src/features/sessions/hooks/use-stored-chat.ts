import { useQuery } from '@tanstack/react-query'
import { chatQueryOptions } from '../sessions-api'

// The chat as the server keeps it, polled while a turn started elsewhere runs.
export function useStoredChat() {
  return useQuery(chatQueryOptions(true))
}
