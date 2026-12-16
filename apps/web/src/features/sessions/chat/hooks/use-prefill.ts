import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { ChatLocationState } from '../chat.types'

function prefillFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null
  const { prefill } = state as ChatLocationState
  return typeof prefill === 'string' && prefill.length > 0 ? prefill : null
}

// The text the chat was opened with for the composer, keyed by the navigation that brought it, and a way
// to drop it once sent. It is taken out of the history state straight away, so a reload doesn't bring it back.
export function usePrefill(): [prefill: { text: string; key: string } | null, clear: () => void] {
  const { pathname, state, key } = useLocation()
  const navigate = useNavigate()

  const incoming = prefillFrom(state)
  const [prefill, setPrefill] = useState<{ text: string; key: string } | null>(null)

  // Set during render, as React allows, so the composer opens with it.
  if (incoming !== null && prefill?.key !== key) setPrefill({ text: incoming, key })

  useEffect(() => {
    if (incoming !== null) void navigate(pathname, { replace: true, state: null })
  }, [incoming, navigate, pathname])

  return [prefill, useCallback(() => setPrefill(null), [])]
}
