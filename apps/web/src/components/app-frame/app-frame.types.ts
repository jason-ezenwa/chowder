import type { ReactNode } from 'react'

export type Crumb = { label: string; to: string }

export type PageHeaderProps = {
  title: string
  // Under the title, such as the company.
  sub?: string
  // A status pill after the title, from md up.
  badge?: ReactNode
  // Where the page sits. With no `back`, the back button goes to the last crumb.
  crumbs?: Crumb[]
  actions?: ReactNode
  // The path the surface back button goes to. No button without it or a crumb.
  back?: string
  // Floats over the page, title and actions on white surfaces, so content scrolls under it, as on a chat.
  floating?: boolean
}
