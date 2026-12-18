import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import {
  API_PORT,
  API_URL,
  CHOWDECK_FIXTURES_DIR,
  CHOWDECK_MCP_URL,
  CLIENT_IP_HEADER,
  E2E_DIR,
  FAKE_APIS,
  FAKE_CHOWDECK_ENTRY,
  FAKE_CHOWDECK_OUT_DIR,
  OUTBOX_DIR,
  SERVER_DIR,
  WEB_DIR,
  WEB_OUT_DIR,
  WEB_PORT,
  WEB_URL,
} from './e2e.constants.mjs'

const children = []

// Async, not spawnSync: a blocked event loop stops reading the in-memory
// MongoDB's log pipe, and mongod stalls once that pipe fills.
async function run(command, args, options) {
  const code = await new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', ...options })
    child.on('error', reject)
    child.on('exit', resolve)
  })
  if (code !== 0) throw new Error(`${command} ${args.join(' ')} failed`)
}

function start(command, args, options) {
  const child = spawn(command, args, { stdio: 'inherit', ...options })
  children.push(child)
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`${command} exited with ${code}`)
      void stop(1)
    }
  })
  return child
}

async function waitFor(url, timeoutMs = 60_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`${url} did not come up`)
}

let mongo
let stopping = false

async function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill('SIGTERM')
  await mongo?.stop()
  process.exit(code)
}

process.on('SIGINT', () => void stop())
process.on('SIGTERM', () => void stop())

rmSync(OUTBOX_DIR, { recursive: true, force: true })

mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } })

const serverEnv = {
  ...process.env,
  MONGODB_URI: mongo.getUri(),
  PORT: String(API_PORT),
  APP_ENV: 'local',
  BETTER_AUTH_URL: API_URL,
  BETTER_AUTH_SECRET: randomBytes(32).toString('base64'),
  FRONTEND_URL: WEB_URL,
  APP_ANTHROPIC_API_KEY: 'e2e-anthropic-key',
  RESEND_API_KEY: 'e2e-resend-key',
  EMAIL_FROM: '',
  R2_ACCOUNT_ID: 'e2e-account',
  R2_ACCESS_KEY_ID: 'e2e-access-key',
  R2_SECRET_ACCESS_KEY: 'e2e-secret-key',
  R2_BUCKET_NAME: 'e2e-bucket',
  TRUSTED_CLIENT_IP_HEADER: CLIENT_IP_HEADER,
  CHOWDECK_MCP_URL,
  CHOWDECK_TOKEN_KEY: randomBytes(32).toString('base64'),
  CHOWDECK_TIMEOUT_MS: '10000',
}

// The server tests' fake Chowdeck is TypeScript with extensionless imports, which Node can't load as-is:
// bundle it, with its fixtures, into one module for fake-apis.mjs. msw stays external so it shares the
// fake APIs' copy.
async function bundleFakeChowdeck() {
  const require = createRequire(join(WEB_DIR, 'package.json'))
  const { build } = await import(pathToFileURL(require.resolve('vite')).href)

  await build({
    configFile: false,
    root: E2E_DIR,
    logLevel: 'warn',
    // The spike fixtures read their JSON next to the fixture module.
    define: { __dirname: JSON.stringify(CHOWDECK_FIXTURES_DIR) },
    build: {
      ssr: FAKE_CHOWDECK_ENTRY,
      outDir: FAKE_CHOWDECK_OUT_DIR,
      emptyOutDir: true,
      target: 'node22',
      rollupOptions: {
        external: [/^msw(\/.*)?$/, /^node:/],
        output: { format: 'es', entryFileNames: 'fake-chowdeck.mjs' },
      },
    },
  })
}

await bundleFakeChowdeck()
await run('pnpm', ['build'], { cwd: SERVER_DIR })
await run('pnpm', ['migrate:up'], { cwd: SERVER_DIR, env: serverEnv })
await run('pnpm', ['exec', 'vite', 'build', '--outDir', WEB_OUT_DIR, '--emptyOutDir'], {
  cwd: WEB_DIR,
  env: { ...process.env, VITE_API_URL: API_URL },
})

start('node', ['--import', FAKE_APIS, 'dist/main.js'], { cwd: SERVER_DIR, env: serverEnv })
await waitFor(`${API_URL}/api/health`)

start('pnpm', ['exec', 'vite', 'preview', '--outDir', WEB_OUT_DIR, '--port', String(WEB_PORT), '--strictPort'], { cwd: WEB_DIR })
