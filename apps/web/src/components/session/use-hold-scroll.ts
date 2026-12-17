import { useLayoutEffect, useRef, type RefObject } from 'react'

// Keeps what the reader is looking at in place when older content is added above it: once `topKey`,
// the first item's key, changes, the scroller moves down by however much its content grew.
export function useHoldScroll(
  scroller: RefObject<HTMLElement | null>,
  content: RefObject<HTMLElement | null>,
  topKey: string | undefined,
) {
  // Where the scroller last was, and how tall its content was then.
  const last = useRef({ topKey, top: 0, height: 0 })

  useLayoutEffect(() => {
    const element = scroller.current
    const inner = content.current
    if (!element || !inner) return

    const record = () => {
      last.current.top = element.scrollTop
      last.current.height = element.scrollHeight
    }

    record()
    const observer = new ResizeObserver(record)
    observer.observe(inner)
    observer.observe(element)
    element.addEventListener('scroll', record)

    return () => {
      observer.disconnect()
      element.removeEventListener('scroll', record)
    }
  }, [scroller, content])

  // Before paint, so the older content never shows the reader's place jumping.
  useLayoutEffect(() => {
    const element = scroller.current
    if (!element || last.current.topKey === topKey) return

    const top = last.current.top + element.scrollHeight - last.current.height
    element.scrollTo({ top })
    last.current = { topKey, top, height: element.scrollHeight }
  }, [scroller, topKey])
}
