import { fileURLToPath } from 'node:url'

export const API_PORT = 3100
export const WEB_PORT = 4173
export const API_URL = `http://localhost:${API_PORT}`
export const WEB_URL = `http://localhost:${WEB_PORT}`

export const SERVER_DIR = fileURLToPath(new URL('../server/', import.meta.url))
export const WEB_DIR = fileURLToPath(new URL('../web/', import.meta.url))
export const WEB_OUT_DIR = fileURLToPath(new URL('./.web-dist/', import.meta.url))
export const FAKE_APIS = fileURLToPath(new URL('./fake-apis.mjs', import.meta.url))
export const OUTBOX_DIR = fileURLToPath(new URL('./.outbox/', import.meta.url))

export const PLAN = {
  weekOf: '2026-12-14',
  days: [{ day: 'mon', meal: { title: 'Jollof rice and chicken', restaurant: 'Mama Put Lekki', price: 450000, vendorId: 77, itemId: 9001 } }],
}
export const AGENT_REPLY = 'I saved your meal plan.'
