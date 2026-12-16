import { NAV_ITEMS } from '@chowder/contracts'
import { Link, useLocation } from 'react-router'
import { BottomNav, BottomNavItem } from '@/components/ui/bottom-nav'
import { NAV_ICON_COMPONENTS } from './app-frame.constants'
import { isCurrentNavItem } from './app-nav.utils'

// The app's main nav: Chat, Orders and Profile from the app config, the current one marked.
export function AppNav({ className }: { className?: string }) {
  const { pathname } = useLocation()

  return (
    <BottomNav aria-label="Main" className={className}>
      {NAV_ITEMS.map((item) => {
        const Icon = NAV_ICON_COMPONENTS[item.icon]
        const current = isCurrentNavItem(item, pathname)

        return (
          <BottomNavItem key={item.path} asChild>
            <Link to={item.path} aria-current={current ? 'page' : undefined}>
              <Icon weight={current ? 'fill' : 'regular'} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </Link>
          </BottomNavItem>
        )
      })}
    </BottomNav>
  )
}
