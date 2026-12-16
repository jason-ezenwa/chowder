import { dietLabel, leaveOutLabel, usualSpendLabel, type Diet, type Tastes } from '@chowder/contracts'
import { NO_RESTRICTIONS } from './tastes.constants'
import type { DietChip } from './tastes.types'

function listed(items: string[]): string {
  return items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items.at(-1)}` : items.join('')
}

// One line for the Preferences row, such as "Halal · no pork or okra · ₦5k".
export function tastesSummary({ diets, leaveOut, usualSpend }: Tastes): string {
  const parts = [diets.length > 0 ? diets.map(dietLabel).join(', ') : 'No restrictions']

  if (leaveOut.length > 0) parts.push(`no ${listed(leaveOut.map((item) => leaveOutLabel(item).toLowerCase()))}`)
  if (usualSpend !== 'any') parts.push(usualSpendLabel(usualSpend))

  return parts.join(' · ')
}

// The diet chips to show pressed: No restrictions stands for an empty list.
export function dietChipsFor(diets: readonly Diet[]): DietChip[] {
  return diets.length > 0 ? [...diets] : [NO_RESTRICTIONS]
}

// Picking No restrictions clears the diets; picking a diet unpicks No restrictions.
export function dietsFromChips(previous: readonly Diet[], chips: readonly DietChip[]): Diet[] {
  if (previous.length > 0 && chips.includes(NO_RESTRICTIONS)) return []
  return chips.filter((chip): chip is Diet => chip !== NO_RESTRICTIONS)
}
