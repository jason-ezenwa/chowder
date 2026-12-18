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

// The fake Chowdeck, bundled from the server's test code at stack start.
export const E2E_DIR = fileURLToPath(new URL('./', import.meta.url))
export const FAKE_CHOWDECK_ENTRY = fileURLToPath(new URL('./fake-chowdeck.entry.ts', import.meta.url))
export const FAKE_CHOWDECK_OUT_DIR = fileURLToPath(new URL('./.fake-chowdeck/', import.meta.url))
export const CHOWDECK_FIXTURES_DIR = fileURLToPath(new URL('../server/test/fixtures/chowdeck/', import.meta.url))
export const CHOWDECK_MCP_URL = 'https://mcp.chowdeck.test/mcp'
export const CHOWDECK_AUTHORIZE_URL = 'https://mcp.chowdeck.test/oauth/authorize'

// How short the fake Chowdeck says the wallet is, in kobo: unlike any order total.
export const WALLET_SHORTFALL = 52500

// Lets a test steer the fakes in the server process. Bound to localhost.
export const FAKE_CONTROL_PORT = 3199
export const FAKE_CONTROL_URL = `http://127.0.0.1:${FAKE_CONTROL_PORT}`

// The server trusts this header for the client's IP, so each test's user can sign up from their own.
export const CLIENT_IP_HEADER = 'x-e2e-client-ip'
