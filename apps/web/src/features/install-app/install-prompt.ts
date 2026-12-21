import type { BeforeInstallPromptEvent, InstallState } from './install-app.types'

// Chromium offers to install once, early, and only to a page listening then. Importing this module starts
// listening, so main.tsx imports it before the app renders.
let state: InstallState = { prompt: null, installed: isStandalone() }
const listeners = new Set<() => void>()

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true)
}

function set(next: Partial<InstallState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  set({ prompt: event as BeforeInstallPromptEvent })
})

window.addEventListener('appinstalled', () => set({ prompt: null, installed: true }))

export function subscribeToInstallState(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function installState() {
  return state
}

// A prompt can be shown once. Chromium sends a fresh one later if it's dismissed.
export async function showInstallPrompt() {
  const { prompt } = state
  if (!prompt) return

  set({ prompt: null })
  await prompt.prompt()
}
