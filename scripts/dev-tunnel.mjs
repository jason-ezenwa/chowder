// `pnpm dev:tunnel`: runs the app behind a Cloudflare quick tunnel, so Chowdeck can
// fetch our client metadata and redirect back after sign-in. Each run gets a new
// random URL, which is a new Chowdeck client, so sign in to Chowdeck again.
// Needs `cloudflared` installed (brew install cloudflared).
//
// `pnpm dev:tunnel --preview` serves a production build of the web app instead of the
// Vite dev server: far fewer requests through the tunnel, so pages load much faster,
// but no hot reload. Rerun it after changing web code.
import { spawn } from 'node:child_process';

const PREVIEW = process.argv.includes('--preview');

// An IPv4 address, not localhost: macOS can resolve localhost to ::1 for one side
// and 127.0.0.1 for the other, which shows as a 502 through the tunnel.
const WEB_URL = 'http://127.0.0.1:5173';
const TUNNEL_URL_PATTERN = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;
// Lines from Vite (dev and preview) and Nest once the web app and the API are up.
const READY_PATTERNS = [/ready in|Local:/, /Application listening/];

const tunnel = spawn('cloudflared', ['tunnel', '--url', WEB_URL], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

tunnel.on('error', () => {
  console.error('Could not start cloudflared. Install it with: brew install cloudflared');
  process.exit(1);
});

const children = new Set();
let started = false;

function stopAll(signal) {
  for (const child of children) child.kill(signal);
  tunnel.kill(signal);
}

// Streamed, not Turbo's full-screen UI, which clears the banner away. The banner is
// said again as the web app and the API come up, so it sits near the bottom.
function run(args, env, { banner, pending }) {
  const child = spawn('pnpm', args, {
    stdio: ['inherit', 'pipe', 'pipe'],
    env: { ...process.env, FORCE_COLOR: '1', ...env },
  });
  children.add(child);

  const relay = (target) => (data) => {
    target.write(data);
    for (const pattern of pending) {
      if (pattern.test(data.toString())) {
        pending.delete(pattern);
        console.log(banner);
      }
    }
  };
  child.stdout.on('data', relay(process.stdout));
  child.stderr.on('data', relay(process.stderr));

  return child;
}

// Any long-running child exiting ends the run.
function untilExit(child) {
  child.on('exit', (code) => {
    children.delete(child);
    stopAll();
    process.exit(code ?? 0);
  });
}

function start(url) {
  const banner = `\nChowder is on ${url}\n`;
  console.log(banner);

  const env = { CHOWDER_DEV_TUNNEL: '1', CHOWDER_PUBLIC_URL: url };
  const pending = new Set(READY_PATTERNS);

  if (!PREVIEW) {
    untilExit(run(['turbo', 'run', 'dev', '--ui=stream'], env, { banner, pending }));
    return;
  }

  // The build bakes in the tunnel's URL, so it runs after the tunnel is up.
  console.log('Building the web app for the tunnel…\n');
  const build = run(['turbo', 'run', 'build', '--filter=web', '--ui=stream'], env, { banner, pending: new Set() });
  build.on('exit', (code) => {
    children.delete(build);
    if (code !== 0) {
      stopAll();
      process.exit(code ?? 1);
    }

    untilExit(run(['turbo', 'run', 'dev', '--filter=server', '--ui=stream'], env, { banner, pending }));
    untilExit(run(['--filter', 'web', 'preview'], env, { banner, pending }));
  });
}

// cloudflared prints the tunnel's URL to stderr once it is up.
function onTunnelOutput(chunk) {
  const url = chunk.toString().match(TUNNEL_URL_PATTERN)?.[0];
  if (!url || started) return;

  started = true;
  start(url);
}

tunnel.stdout.on('data', onTunnelOutput);
tunnel.stderr.on('data', onTunnelOutput);
tunnel.on('exit', (code) => {
  for (const child of children) child.kill();
  process.exit(code ?? 1);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => stopAll(signal));
}
