import type { ChowdeckReturnPath } from '@chowder/contracts'
import { useMutation } from '@tanstack/react-query'
import { useEffect } from 'react'
import { startConnect } from '../../chowdeck-api'
import { RETURN_TO_STORAGE_KEY } from '../../chowdeck.constants'

// Leaves for Chowdeck's sign-in, remembering where the flow started for a cancelled sign-in.
export function useStartConnect() {
  const mutation = useMutation({
    mutationFn: (returnTo: ChowdeckReturnPath) => startConnect(returnTo),
    onSuccess: ({ authorizationUrl }, returnTo) => {
      sessionStorage.setItem(RETURN_TO_STORAGE_KEY, returnTo)
      window.location.assign(authorizationUrl)
    },
  })

  const { reset } = mutation

  // Back from Chowdeck can restore this page from the bfcache, still mid-redirect, so start it fresh.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset()
    }

    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [reset])

  return mutation
}
