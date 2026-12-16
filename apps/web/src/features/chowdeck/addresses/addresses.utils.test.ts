import type { ResolvedAddress, SavedAddress } from '@chowder/contracts'
import { describe, expect, it } from 'vitest'
import {
  addFlowStateFrom,
  addressDetail,
  addressTitle,
  confirmStateFrom,
  initialSelection,
  splitDescription,
} from './addresses.utils'

const HOME: SavedAddress = {
  id: 1,
  prettyName: '12 Admiralty Way',
  tag: 'home',
  street: 'Admiralty Way',
  houseNumber: '12',
  floor: null,
  city: 'Lekki Phase 1',
  state: 'Lagos',
  country: 'Nigeria',
}

const RESOLVED: ResolvedAddress = {
  street: '12 Admiralty Way',
  prettyName: '12 Admiralty Way',
  city: 'Lekki Phase 1',
  state: 'Lagos',
  country: 'Nigeria',
  latitude: 6.4474,
  longitude: 3.4723,
}

const WORK: SavedAddress = { ...HOME, id: 2, tag: 'work', prettyName: '3 Alfred Rewane Road', city: 'Ikoyi' }

describe('initialSelection', () => {
  it('selects the only address', () => {
    expect(initialSelection([HOME], {})).toBe(1)
  })

  it('selects nothing when there are several', () => {
    expect(initialSelection([HOME, WORK], {})).toBeNull()
  })

  it('selects an address just added', () => {
    expect(initialSelection([HOME, WORK], { addedId: 2 })).toBe(2)
  })

  it('keeps the current default while it is still saved', () => {
    expect(initialSelection([HOME, WORK], { defaultId: 2 })).toBe(2)
    expect(initialSelection([HOME, WORK], { defaultId: 9 })).toBeNull()
  })
})

describe('addressTitle', () => {
  it('names an address by its tag', () => {
    expect(addressTitle(HOME)).toBe('Home')
  })

  it('falls back to the pretty name, then the street', () => {
    expect(addressTitle({ ...HOME, tag: null })).toBe('12 Admiralty Way')
    expect(addressTitle({ ...HOME, tag: null, prettyName: null })).toBe('Admiralty Way')
  })
})

describe('addressDetail', () => {
  it('reads the pretty name and the area', () => {
    expect(addressDetail(HOME)).toBe('12 Admiralty Way, Lekki Phase 1')
  })

  it('leaves out what the title already says', () => {
    expect(addressDetail({ ...HOME, tag: null })).toBe('Lekki Phase 1')
  })
})

describe('splitDescription', () => {
  it('splits a suggestion into the place and the area', () => {
    expect(splitDescription('12 Admiralty Way, Lekki Phase 1, Lagos')).toEqual({
      main: '12 Admiralty Way',
      area: 'Lekki Phase 1, Lagos',
    })
  })

  it('keeps a description with no area whole', () => {
    expect(splitDescription('Lekki')).toEqual({ main: 'Lekki', area: null })
  })
})

describe('addFlowStateFrom', () => {
  it('keeps where the flow started and where connecting again returns to', () => {
    expect(addFlowStateFrom({ back: '/connect/chowdeck/address', returnTo: '/onboarding/connect' }, '/profile/delivery-addresses')).toEqual({
      back: '/connect/chowdeck/address',
      returnTo: '/onboarding/connect',
      setAsDefault: false,
    })
  })

  it('falls back for a return path the connect flow does not allow', () => {
    expect(addFlowStateFrom({ back: '/chat', returnTo: 'https://evil.example' }, '/profile/delivery-addresses').returnTo).toBe(
      '/profile/delivery-addresses',
    )
  })
})

describe('confirmStateFrom', () => {
  it('reads the resolved address', () => {
    expect(confirmStateFrom({ back: '/chat', address: RESOLVED }, '/profile/delivery-addresses')?.address).toEqual(RESOLVED)
  })

  it('refuses an address that is not a resolved address', () => {
    expect(confirmStateFrom({ back: '/chat', address: { street: '12 Admiralty Way' } }, '/profile/delivery-addresses')).toBeNull()
    expect(confirmStateFrom({ back: '/chat', address: { ...RESOLVED, latitude: 'north' } }, '/profile/delivery-addresses')).toBeNull()
  })
})
