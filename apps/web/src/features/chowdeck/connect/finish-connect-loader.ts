import { redirect, type LoaderFunctionArgs } from 'react-router'
import { queryClient } from '@/lib/query-client'
import { finishConnect } from '../chowdeck-api'
import { CHOWDECK_QUERY_KEYS, RETURN_TO_STORAGE_KEY } from '../chowdeck.constants'
import { addressPickerPath, returnPathFrom } from '../chowdeck.utils'
import type { CallbackLoaderData } from './connect.types'
import { callbackFailureFor } from './connect.utils'

// Chowdeck's redirect back: finish the sign-in once, in the loader, then replace this page with the address picker.
export async function finishConnectLoader({ request }: LoaderFunctionArgs): Promise<CallbackLoaderData> {
  const params = new URL(request.url).searchParams
  const code = params.get('code')
  const state = params.get('state')
  // RFC 9207: the issuer Chowdeck names, which the server checks against the one it signed in with.
  const iss = params.get('iss') ?? undefined
  const returnTo = returnPathFrom(sessionStorage.getItem(RETURN_TO_STORAGE_KEY))

  if (params.has('error')) return { failure: 'cancelled', returnTo }
  if (!code || !state) return { failure: 'failed', returnTo }

  let finishedReturnTo

  try {
    finishedReturnTo = (await finishConnect({ code, state, iss })).returnTo
  } catch (error) {
    return { failure: callbackFailureFor(error), returnTo }
  }

  sessionStorage.removeItem(RETURN_TO_STORAGE_KEY)
  await queryClient.invalidateQueries({ queryKey: CHOWDECK_QUERY_KEYS.connection })
  throw redirect(addressPickerPath(finishedReturnTo))
}
