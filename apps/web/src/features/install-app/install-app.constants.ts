import type { InstallGuide, InstallGuideContent } from './install-app.types'

export const INSTALL_GUIDES: Record<InstallGuide, InstallGuideContent> = {
  ios: {
    line: 'Add it to your home screen to open it like any other app.',
    steps: ['Tap the Share button in the browser bar.', 'Scroll down and tap Add to Home Screen.', 'Tap Add.'],
  },
  'mac-safari': {
    line: 'Add it to your Dock to open it like any other app.',
    steps: ['In the menu bar, choose File, then Add to Dock.', 'Click Add.'],
  },
}
