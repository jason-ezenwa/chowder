import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { rmSync } from 'node:fs'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import {
  API_PORT,
  API_URL,
  FAKE_APIS,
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
  TRUSTED_CLIENT_IP_HEADER: '',
}

await run('pnpm', ['build'], { cwd: SERVER_DIR })
await run('pnpm', ['migrate:up'], { cwd: SERVER_DIR, env: serverEnv })
await run('pnpm', ['exec', 'vite', 'build', '--outDir', WEB_OUT_DIR, '--emptyOutDir'], {
  cwd: WEB_DIR,
  env: { ...process.env, VITE_API_URL: API_URL },
})

start('node', ['--import', FAKE_APIS, 'dist/main.js'], { cwd: SERVER_DIR, env: serverEnv })
await waitFor(`${API_URL}/api/health`)

start('pnpm', ['exec', 'vite', 'preview', '--outDir', WEB_OUT_DIR, '--port', String(WEB_PORT), '--strictPort'], { cwd: WEB_DIR })
