import type { Tastes } from '@chowder/contracts'
import type { DIET_CHIPS } from './tastes.constants'

export type DietChip = (typeof DIET_CHIPS)[number]['value']

export type TastePickersProps = {
  value: Tastes
  onChange: (value: Tastes) => void
}
