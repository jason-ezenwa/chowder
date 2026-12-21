/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { APP_CONFIG, CHOWDECK_CLIENT_PATHS, chowdeckClientMetadata } from '@chowder/contracts'
import path from 'node:path'
import { defineConfig, type Plugin, type ProxyOptions } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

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

// `pnpm dev:tunnel`: the app on a Cloudflare quick tunnel (or ngrok with --ngrok), so Chowdeck can fetch our client
// metadata and redirect back to it. The API is proxied through the tunnel too.
const TUNNEL_DEV = process.env.CHOWDER_DEV_TUNNEL === '1'

// The web app's public origin, which makes our Chowdeck client id.
const PUBLIC_URL = process.env.CHOWDER_PUBLIC_URL

// Serves the Chowdeck client metadata document (CIMD) in dev and writes it into the build.
// It's served as JSON with no redirect, as Chowdeck fetches it by URL.
function chowdeckClientMetadataPlugin(): Plugin {
  const document = () => (PUBLIC_URL ? `${JSON.stringify(chowdeckClientMetadata(PUBLIC_URL), null, 2)}\n` : null)

  return {
    name: 'chowdeck-client-metadata',
    configureServer(server) {
      server.middlewares.use(CHOWDECK_CLIENT_PATHS.metadata, (_request, response, next) => {
        const body = document()
        if (!body) return next()

        response.setHeader('Content-Type', 'application/json')
        response.end(body)
      })
    },
    generateBundle() {
      const body = document()

      // Without it Chowdeck can't fetch our client id. CI refuses to deploy such a build.
      if (!body) {
        this.warn('CHOWDER_PUBLIC_URL is not set, so the build has no Chowdeck client metadata')
        return
      }

      this.emitFile({ type: 'asset', fileName: CHOWDECK_CLIENT_PATHS.metadata.slice(1), source: body })
    },
  }
}

// `pnpm dev:tunnel --preview` serves a build with `vite preview` on the same port instead.
const tunnelServer = { host: '127.0.0.1', allowedHosts: ['.trycloudflare.com', '.ngrok-free.app', '.ngrok-free.dev', '.ngrok.app', '.ngrok.dev'], proxy: { '/api': apiProxy } }

const tunnelDev = {
  define: { 'import.meta.env.VITE_API_URL': 'window.location.origin' },
  server: tunnelServer,
  preview: { ...tunnelServer, port: 5173, strictPort: true },
}

const httpsDev = {
  plugins: [basicSsl()],
  define: { 'import.meta.env.VITE_API_URL': 'window.location.origin' },
  server: { host: true, proxy: { '/api': apiProxy } },
}

// Makes the app installable: the web app manifest, and a service worker that keeps the app shell so it opens offline.
// The API and personal data are never cached. A new version installs quietly and applies on the next open.
const pwa = VitePWA({
  registerType: 'autoUpdate',
  injectRegister: 'script-defer',
  manifest: {
    id: '/',
    name: APP_CONFIG.name,
    short_name: APP_CONFIG.name,
    description: 'Tell Chowder what you feel like and it picks what to eat, then orders it.',
    start_url: '/chat',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/pwa/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  // The icons are already in globPatterns.
  includeManifestIcons: false,
  workbox: {
    // A new version takes over as soon as it's installed. The plugin only sets these for its own 'auto' register
    // script, so without them an update waits until every tab is closed, which a refresh never does.
    skipWaiting: true,
    clientsClaim: true,
    // The shell, Wisp and the fonts. The landing photos and fonts for other scripts load when needed.
    globPatterns: ['**/*.{js,css,html,svg,woff2}', 'assets/wisp-*.webp', 'pwa/*.png'],
    globIgnores: ['**/geist-{cyrillic,vietnamese}-*'],
    // Every app route opens the cached shell. The Chowdeck client metadata is a real file, and the dev tunnel
    // proxies the API on this origin, so neither is ever the shell.
    navigateFallback: '/index.html',
    navigateFallbackDenylist: [/^\/oauth\//, /^\/api\//],
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), chowdeckClientMetadataPlugin(), pwa, ...(HTTPS_DEV ? httpsDev.plugins : [])],
  ...(HTTPS_DEV && { define: httpsDev.define, server: httpsDev.server }),
  ...(TUNNEL_DEV && tunnelDev),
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
