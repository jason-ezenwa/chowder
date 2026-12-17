import type { ChowdeckReturnPath, ResolvedAddress, SavedAddress, SavedAddressesResponse } from '@chowder/contracts'
import type { UseQueryResult } from '@tanstack/react-query'

export type SelectionHints = {
  addedId?: number
  defaultId?: number
}

// Router state through the add flow: where it started, where connecting again returns to,
// and whether the new address becomes the default.
export type AddFlowState = {
  back: string
  returnTo: ChowdeckReturnPath
  setAsDefault?: boolean
}

export type ConfirmAddressState = AddFlowState & { address: ResolvedAddress }

// Router state the add flow comes back with.
export type AddedAddressState = { addedAddressId: number }

export type AddressRadioListProps = {
  addresses: SavedAddress[]
  value: number | null
  onChange: (id: number) => void
  disabled?: boolean
}

export type SavedAddressOptionsProps = Omit<AddressRadioListProps, 'addresses'> & {
  query: UseQueryResult<SavedAddressesResponse>
  reconnectTo: ChowdeckReturnPath
  // Skeleton rows shown while the addresses load.
  placeholders?: number
}

export type AddressesErrorProps = {
  error: unknown
  // Where connecting again returns to, when the error needs it.
  reconnectTo: ChowdeckReturnPath
  onRetry?: () => void
}

export type AddressPickerProps = { returnTo: ChowdeckReturnPath }

export type AddressSearchProps = { addFlow: AddFlowState }

export type AddressConfirmProps = { confirm: ConfirmAddressState }

export type SavedAddressListProps = { defaultId: number | null }

export type Coordinates = { latitude: number; longitude: number }
