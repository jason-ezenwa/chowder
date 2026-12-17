import type { ResolveAddressRequest } from '@chowder/contracts'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { PATHS } from '@/lib/auth/auth.constants'
import { resolveAddress } from '../../chowdeck-api'
import type { AddFlowState, ConfirmAddressState } from '../addresses.types'

// Resolves a suggestion or a location, then opens it to confirm.
export function useResolveAddress(addFlow: AddFlowState) {
  const navigate = useNavigate()

  return useMutation({
    mutationFn: (request: ResolveAddressRequest) => resolveAddress(request),
    onSuccess: ({ address }) => {
      const state: ConfirmAddressState = { ...addFlow, address }
      navigate(PATHS.confirmAddress, { state })
    },
  })
}
