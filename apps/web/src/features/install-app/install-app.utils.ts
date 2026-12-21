import type { InstallGuide } from './install-app.types'

// Browsers inside other apps (Instagram, Facebook, the Google app, LinkedIn and the like) have no Add to Home Screen.
const IN_APP_BROWSER = /FBAN|FBAV|Instagram|GSA\/|LinkedInApp|Line\/|Snapchat|TikTok|Twitter/

// Which steps to show where the browser can't install the app itself, or null where it can't be installed at all.
// iPadOS reports a Mac, so a touch screen tells them apart. Add to Dock came with Safari 17.
export function installGuideFor({ userAgent, maxTouchPoints }: { userAgent: string; maxTouchPoints: number }): InstallGuide | null {
  if (IN_APP_BROWSER.test(userAgent)) return null

  const mac = userAgent.includes('Macintosh')
  if (/iPhone|iPad|iPod/.test(userAgent) || (mac && maxTouchPoints > 1)) return 'ios'

  const safariVersion = Number(/Version\/(\d+)/.exec(userAgent)?.[1] ?? 0)
  const safari = userAgent.includes('Safari/') && !/Chrome|Chromium|Edg|Firefox|OPR/.test(userAgent)
  if (mac && safari && safariVersion >= 17) return 'mac-safari'

  return null
}
