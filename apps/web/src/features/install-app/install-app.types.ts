import type { ReactNode } from 'react'

// Where the browser has no install button of its own, so we show the steps instead.
export type InstallGuide = 'ios' | 'mac-safari'

// Chromium's install prompt, held back so we can show it when asked. Not in the DOM typings yet.
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export interface InstallState {
  prompt: BeforeInstallPromptEvent | null
  installed: boolean
}

export interface InstallGuideSheetProps {
  guide: InstallGuide
  open: boolean
  onOpenChange: (open: boolean) => void
}

export interface InstallGuideContent {
  line: string
  steps: string[]
}

export interface InstallAppProps {
  children: ReactNode
}
