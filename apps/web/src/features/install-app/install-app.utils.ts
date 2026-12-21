import type { InstallGuide } from './install-app.types'

// Which steps to show where the browser can't install the app itself, or null where it can't be installed at all.
// iPadOS reports a Mac, so a touch screen tells them apart.
export function installGuideFor({ userAgent, maxTouchPoints }: { userAgent: string; maxTouchPoints: number }): InstallGuide | null {
  const mac = userAgent.includes('Macintosh')

  if (/iPhone|iPad|iPod/.test(userAgent) || (mac && maxTouchPoints > 1)) return 'ios'
  if (mac && userAgent.includes('Safari/') && !/Chrome|Chromium|Edg|Firefox|OPR/.test(userAgent)) return 'mac-safari'

  return null
}
