import type { FormEventHandler, ReactNode } from 'react'

export type AuthShellProps = {
  // Where the top bar's back button goes; false leaves it out.
  back?: string | false
  // Router state for the back link, such as where a multi-step flow started.
  backState?: unknown
  // The top bar's title, such as "Step 1 of 3".
  barTitle?: string
  children: ReactNode
}

export type AuthCardProps = Pick<AuthShellProps, 'back' | 'barTitle'> & {
  title: string
  description: string
  submitLabel: string
  submitting: boolean
  onSubmit: FormEventHandler<HTMLFormElement>
  // The way to the other auth page, under the submit button.
  alternative: ReactNode
  children: ReactNode
}

export type AuthNoticeProps = {
  title: string
  description: string
  action: { label: string; to: string }
}

export type AuthPanelProps = {
  title: string
  description: ReactNode
  // Under the heading, such as a status line.
  children?: ReactNode
  // Pinned to the bottom of the screen on phones.
  actions: ReactNode
}
