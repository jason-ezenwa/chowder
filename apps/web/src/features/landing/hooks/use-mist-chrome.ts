import { useEffect } from 'react'

// Paints the browser's status bar and overscroll Mist while the landing page is open.
export function useMistChrome() {
  useEffect(() => {
    const root = document.documentElement
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const previousThemeColor = meta?.content

    const mist = getComputedStyle(root).getPropertyValue('--mist').trim()

    root.dataset.chrome = 'mist'
    if (meta && mist) meta.content = mist

    return () => {
      delete root.dataset.chrome
      if (meta && previousThemeColor) meta.content = previousThemeColor
    }
  }, [])
}
