import { NAV_ITEMS } from '@chowder/contracts'
import { describe, expect, it } from 'vitest'
import { isCurrentNavItem } from './app-nav.utils'

function currentLabels(pathname: string) {
  return NAV_ITEMS.filter((item) => isCurrentNavItem(item, pathname)).map((item) => item.label)
}

describe('isCurrentNavItem', () => {
  it('marks the item whose path the page is on', () => {
    expect(currentLabels('/chat')).toEqual(['Chat'])
    expect(currentLabels('/orders')).toEqual(['Orders'])
  })

  it('marks Profile on its sub-pages', () => {
    expect(currentLabels('/profile/preferences')).toEqual(['Profile'])
  })

  it('marks Chat on a session', () => {
    expect(currentLabels('/sessions/abc')).toEqual(['Chat'])
  })
})
