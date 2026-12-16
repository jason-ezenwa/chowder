import { DEFAULT_USUAL_SPEND, type Tastes } from '@chowder/contracts'

// Nothing picked: no restrictions, nothing left out, any spend.
export const EMPTY_TASTES: Tastes = { diets: [], leaveOut: [], usualSpend: DEFAULT_USUAL_SPEND }
