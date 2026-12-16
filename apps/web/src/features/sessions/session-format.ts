import { UTCDate } from '@date-fns/utc'
import { format } from 'date-fns'

// "December 1". The monthly cap resets on the UTC calendar month, so the date is read in UTC.
export function formatResetDate(iso: string): string {
  return format(new UTCDate(iso), 'MMMM d')
}
