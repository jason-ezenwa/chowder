import { UTCDate } from '@date-fns/utc'
import { format, parseISO } from 'date-fns'

// "Nov 22", in the viewer's own time zone.
export function formatShortDate(iso: string): string {
  return format(parseISO(iso), 'MMM d')
}

// "December 1". The monthly cap resets on the UTC calendar month, so the date is read in UTC.
export function formatResetDate(iso: string): string {
  return format(new UTCDate(iso), 'MMMM d')
}
