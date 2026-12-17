import {
  ADDRESS_TAGS,
  CHOWDECK_RETURN_PATHS,
  isOneOf,
  resolvedAddressSchema,
  type ChowdeckReturnPath,
  type SavedAddress,
} from '@chowder/contracts'
import type { AddFlowState, ConfirmAddressState, SelectionHints } from './addresses.types'

// An address just added wins, then the default while it's still saved, then the only one there is.
export function initialSelection(addresses: SavedAddress[], { addedId, defaultId }: SelectionHints): number | null {
  const ids = addresses.map((address) => address.id)

  if (addedId !== undefined && ids.includes(addedId)) return addedId
  if (defaultId !== undefined && ids.includes(defaultId)) return defaultId
  return addresses.length === 1 ? addresses[0].id : null
}

function tagLabel(tag: string | null): string | null {
  if (!tag) return null
  return ADDRESS_TAGS.find((known) => known.value === tag.toLowerCase())?.label ?? tag
}

export function addressTitle(address: SavedAddress): string {
  return tagLabel(address.tag) ?? address.prettyName ?? address.street ?? 'Saved address'
}

export function addressDetail(address: SavedAddress): string {
  const title = addressTitle(address)
  return [address.prettyName ?? address.street, address.city].filter((part) => part && part !== title).join(', ')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// Router state survives a reload but not a pasted link, so each page checks what it was given.
export function addFlowStateFrom(state: unknown, fallback: ChowdeckReturnPath): AddFlowState {
  if (!isRecord(state) || typeof state.back !== 'string' || !state.back.startsWith('/')) {
    return { back: fallback, returnTo: fallback }
  }

  const returnTo = isOneOf(CHOWDECK_RETURN_PATHS, state.returnTo) ? state.returnTo : fallback
  return { back: state.back, returnTo, setAsDefault: state.setAsDefault === true }
}

export function confirmStateFrom(state: unknown, fallback: ChowdeckReturnPath): ConfirmAddressState | null {
  const address = isRecord(state) ? resolvedAddressSchema.safeParse(state.address) : null
  if (!address?.success) return null
  return { ...addFlowStateFrom(state, fallback), address: address.data }
}

export function addedAddressIdFrom(state: unknown): number | undefined {
  return isRecord(state) && typeof state.addedAddressId === 'number' ? state.addedAddressId : undefined
}

// A suggestion reads "place, area", shown on two lines.
export function splitDescription(description: string): { main: string; area: string | null } {
  const comma = description.indexOf(',')
  if (comma === -1) return { main: description, area: null }
  return { main: description.slice(0, comma).trim(), area: description.slice(comma + 1).trim() || null }
}

// Optional details are left out rather than sent empty.
export function optionalText(value: string): string | undefined {
  return value.trim() || undefined
}
