import { DAY_PARTS } from './empty.constants'

// "Good afternoon, Tolu." by the local hour, or without a name while it loads.
export function greeting(now: Date, firstName?: string): string {
  const hour = now.getHours()
  const part = DAY_PARTS.find(({ from }) => hour >= from) ?? DAY_PARTS[DAY_PARTS.length - 1]
  return firstName ? `${part.label}, ${firstName}.` : `${part.label}.`
}

// "2026-12-19" in the user's own time zone.
export function localDay(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
