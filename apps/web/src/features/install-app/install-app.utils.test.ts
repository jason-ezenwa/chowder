import { describe, expect, it } from 'vitest'
import { installGuideFor } from './install-app.utils'

const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1'
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1'
const MAC_SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15'
const MAC_CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const MAC_FIREFOX = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0'
const IPHONE_INSTAGRAM =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 361.0.0.35.82 (iPhone15,2; iOS 18_2; en_US)'
const MAC_SAFARI_16 =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15'
const ANDROID_CHROME =
  'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'

describe('installGuideFor', () => {
  it('shows the home screen steps on an iPhone, whichever browser', () => {
    expect(installGuideFor({ userAgent: IPHONE_SAFARI, maxTouchPoints: 5 })).toBe('ios')
    expect(installGuideFor({ userAgent: IPHONE_CHROME, maxTouchPoints: 5 })).toBe('ios')
  })

  it('shows the home screen steps on an iPad that reports a Mac', () => {
    expect(installGuideFor({ userAgent: MAC_SAFARI, maxTouchPoints: 5 })).toBe('ios')
  })

  it('shows the Dock steps in Safari on a Mac', () => {
    expect(installGuideFor({ userAgent: MAC_SAFARI, maxTouchPoints: 0 })).toBe('mac-safari')
  })

  it('shows no steps in a browser inside another app, which has no Add to Home Screen', () => {
    expect(installGuideFor({ userAgent: IPHONE_INSTAGRAM, maxTouchPoints: 5 })).toBeNull()
  })

  it('shows no steps in Safari before 17, which has no Add to Dock', () => {
    expect(installGuideFor({ userAgent: MAC_SAFARI_16, maxTouchPoints: 0 })).toBeNull()
  })

  it('shows no steps where the browser installs the app itself or not at all', () => {
    expect(installGuideFor({ userAgent: MAC_CHROME, maxTouchPoints: 0 })).toBeNull()
    expect(installGuideFor({ userAgent: MAC_FIREFOX, maxTouchPoints: 0 })).toBeNull()
    expect(installGuideFor({ userAgent: ANDROID_CHROME, maxTouchPoints: 5 })).toBeNull()
  })
})
