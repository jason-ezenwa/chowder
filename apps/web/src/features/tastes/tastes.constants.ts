import { DIETS } from '@chowder/contracts'

// The diet chip that stands for an empty list.
export const NO_RESTRICTIONS = 'no-restrictions'

export const DIET_CHIPS = [{ value: NO_RESTRICTIONS, label: 'No restrictions' }, ...DIETS] as const
