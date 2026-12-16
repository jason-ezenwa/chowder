import type { NavItemConfig } from '@chowder/contracts'
import { matchPath } from 'react-router'
import { NAV_ALSO_CURRENT_ON } from './app-frame.constants'

// Whether the page at `pathname` belongs to this nav item.
export function isCurrentNavItem(item: NavItemConfig, pathname: string): boolean {
  if (matchPath({ path: item.path, end: item.end ?? false }, pathname)) return true
  return (NAV_ALSO_CURRENT_ON[item.path] ?? []).some((path) => matchPath({ path, end: false }, pathname))
}
