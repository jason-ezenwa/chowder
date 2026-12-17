import type { NavItemConfig } from '@chowder/contracts'
import { matchPath } from 'react-router'

// Whether the page at `pathname` belongs to this nav item.
export function isCurrentNavItem(item: NavItemConfig, pathname: string): boolean {
  return matchPath({ path: item.path, end: item.end ?? false }, pathname) !== null
}
