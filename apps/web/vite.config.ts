/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { defineConfig, type ProxyOptions } from 'vite'

// Integration tests live in an `__integration__/` folder inside the module
// they cover, matching the server's layout.
const INTEGRATION_DIRS = 'src/**/__integration__/**'

// `pnpm dev:https`: serves the app over HTTPS on the network, so a phone can use Safari's speech
// recognition, which only runs on secure pages. The API is proxied through the same address.
const HTTPS_DEV = process.env.CHOWDER_DEV_HTTPS === '1'
const DEV_API = 'http://localhost:3000'

// The proxied API sees the trusted dev origin, whatever address the phone used.
const apiProxy: ProxyOptions = {
  target: DEV_API,
  configure: (proxy) => {
    proxy.on('proxyReq', (request) => request.setHeader('origin', 'http://localhost:5173'))
  },
}

const httpsDev = {
  plugins: [basicSsl()],
  define: { 'import.meta.env.VITE_API_URL': 'window.location.origin' },
  server: { host: true, proxy: { '/api': apiProxy } },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), ...(HTTPS_DEV ? httpsDev.plugins : [])],
  ...(HTTPS_DEV && { define: httpsDev.define, server: httpsDev.server }),
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    // Behind UTC, so a date read in local time shows the day before.
    env: { TZ: 'America/Los_Angeles' },
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: [INTEGRATION_DIRS],
        },
      },
      {
        extends: true,
        test: {
          name: 'integration',
          include: [`${INTEGRATION_DIRS}/*.integration.test.{ts,tsx}`],
          setupFiles: ['src/test/integration/setup.ts'],
        },
      },
    ],
  },
})
