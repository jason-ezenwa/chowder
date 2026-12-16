import type { SaveAddressRequest, SavedAddress } from '@chowder/contracts'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { saveAddress, setDefaultAddress } from '../../chowdeck-api'
import { CHOWDECK_QUERY_KEYS } from '../../chowdeck.constants'
import { DEFAULT_NOT_SET_MESSAGE } from '../addresses.constants'
import type { AddedAddressState, AddFlowState } from '../addresses.types'

// Saves to the user's Chowdeck account, then goes back to where the add flow started with the new address.
export function useSaveAddress({ back, setAsDefault }: AddFlowState) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  async function save(request: SaveAddressRequest): Promise<SavedAddress> {
    const { address } = await saveAddress(request)
    if (!setAsDefault) return address

    // The address is saved either way, so a failed default doesn't fail the save.
    try {
      queryClient.setQueryData(CHOWDECK_QUERY_KEYS.connection, await setDefaultAddress(address.id))
    } catch {
      toast.error(DEFAULT_NOT_SET_MESSAGE)
    }

    return address
  }

  return useMutation({
    mutationFn: save,
    onSuccess: async (address) => {
      await queryClient.invalidateQueries({ queryKey: CHOWDECK_QUERY_KEYS.addresses })
      const state: AddedAddressState = { addedAddressId: address.id }
      navigate(back, { state })
    },
  })
}
