import { describe, expect, it } from 'vitest'
import { afterAddressPicked, connectPath, retryPath, returnPathFrom } from './chowdeck.utils'

describe('returnPathFrom', () => {
  it('keeps a path the connect flow may return to', () => {
    expect(returnPathFrom('/profile/connected-apps')).toBe('/profile/connected-apps')
  })

  it('falls back to the chat for a missing or unknown path', () => {
    expect(returnPathFrom(null)).toBe('/chat')
    expect(returnPathFrom('https://evil.example/chat')).toBe('/chat')
  })
})

describe('connectPath', () => {
  it('opens the Connect screen with the path to come back to', () => {
    expect(connectPath('/profile/delivery-addresses')).toBe(
      '/connect/chowdeck?returnTo=%2Fprofile%2Fdelivery-addresses',
    )
  })
})

describe('afterAddressPicked', () => {
  it('ends onboarding in the chat, with "Get started"', () => {
    expect(afterAddressPicked('/onboarding/connect')).toEqual({ to: '/chat', label: 'Get started' })
  })

  it('goes back to where the flow started otherwise', () => {
    expect(afterAddressPicked('/profile/connected-apps')).toEqual({ to: '/profile/connected-apps', label: 'Continue' })
  })
})

describe('retryPath', () => {
  it('starts onboarding over on its own connect step', () => {
    expect(retryPath('/onboarding/connect')).toBe('/onboarding/connect')
  })

  it('opens the Connect screen for anywhere else', () => {
    expect(retryPath('/chat')).toBe('/connect/chowdeck?returnTo=%2Fchat')
  })
})
