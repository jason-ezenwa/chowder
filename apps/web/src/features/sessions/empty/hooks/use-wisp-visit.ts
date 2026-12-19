import { useEffect, useState } from 'react'
import { WISP_VISIT_KEY } from '../empty.constants'
import { localDay } from '../empty.utils'

// Wisp drops by the empty chat at most once a day, and leaves as soon as you start typing.
export function useWispVisit() {
  const [visiting, setVisiting] = useState(() => {
    const today = localDay(new Date())
    if (localStorage.getItem(WISP_VISIT_KEY) === today) return false
    localStorage.setItem(WISP_VISIT_KEY, today)
    return true
  })

  useEffect(() => {
    if (!visiting) return
    const leave = () => setVisiting(false)
    document.addEventListener('input', leave)
    return () => document.removeEventListener('input', leave)
  }, [visiting])

  return { visiting, leave: () => setVisiting(false) }
}
