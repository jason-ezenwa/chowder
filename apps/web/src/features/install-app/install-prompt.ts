import type { BeforeInstallPromptEvent, InstallState } from './install-app.types'

// Chromium offers to install once, early, and only to a page listening then, so main.tsx starts listening
// before the app renders.
let state: InstallState = { prompt: null, installed: false }
const listeners = new Set<() => void>()

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true)
}

function set(next: Partial<InstallState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

function holdPrompt(event: Event) {
  event.preventDefault()
  set({ prompt: event as BeforeInstallPromptEvent })
}

function markInstalled() {
  set({ prompt: null, installed: true })
}

// Starts afresh each call, so tests can too.
export function listenForInstallPrompt() {
  state = { prompt: null, installed: isStandalone() }
  window.removeEventListener('beforeinstallprompt', holdPrompt)
  window.removeEventListener('appinstalled', markInstalled)
  window.addEventListener('beforeinstallprompt', holdPrompt)
  window.addEventListener('appinstalled', markInstalled)
}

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
  await prompt.prompt().catch(() => undefined)
}
