import { DAY_PARTS } from './empty.constants'

// "Good afternoon, Tolu." by the local hour, or without a name while it loads.
export function greeting(now: Date, firstName?: string): string {
  const hour = now.getHours()
  const part = DAY_PARTS.find(({ from }) => hour >= from) ?? DAY_PARTS[DAY_PARTS.length - 1]
  return firstName ? `${part.label}, ${firstName}.` : `${part.label}.`
}
