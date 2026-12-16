import type { Tastes, UpdateProfileRequest } from '@chowder/contracts'

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

// The tastes that differ between two versions, or null when nothing changed.
export function changedTastes(previous: Tastes, next: Tastes): UpdateProfileRequest | null {
  const change: UpdateProfileRequest = {}

  if (!sameList(previous.diets, next.diets)) change.diets = next.diets
  if (!sameList(previous.leaveOut, next.leaveOut)) change.leaveOut = next.leaveOut
  if (previous.usualSpend !== next.usualSpend) change.usualSpend = next.usualSpend

  return Object.keys(change).length > 0 ? change : null
}
