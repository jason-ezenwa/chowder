// `pnpm dev:tunnel`: runs the app behind a Cloudflare quick tunnel, so Chowdeck can
// fetch our client metadata and redirect back after sign-in. Each run gets a new
// random URL, which is a new Chowdeck client, so sign in to Chowdeck again.
// Needs `cloudflared` installed (brew install cloudflared).
import { spawn } from 'node:child_process';

const WEB_DEV_URL = 'http://localhost:5173';
const TUNNEL_URL_PATTERN = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;

const tunnel = spawn('cloudflared', ['tunnel', '--url', WEB_DEV_URL], {
  stdio: ['ignore', 'pipe', 'pipe'],
});

tunnel.on('error', () => {
  console.error('Could not start cloudflared. Install it with: brew install cloudflared');
  process.exit(1);
});

let app = null;

// cloudflared prints the tunnel's URL to stderr once it is up.
function onTunnelOutput(chunk) {
  const url = chunk.toString().match(TUNNEL_URL_PATTERN)?.[0];
  if (!url || app) return;

  console.log(`\nChowder is on ${url}\n`);

  app = spawn('pnpm', ['turbo', 'run', 'dev'], {
    stdio: 'inherit',
    env: { ...process.env, CHOWDER_DEV_TUNNEL: '1', CHOWDER_PUBLIC_URL: url },
  });

  app.on('exit', (code) => {
    tunnel.kill();
    process.exit(code ?? 0);
  });
}

tunnel.stdout.on('data', onTunnelOutput);
tunnel.stderr.on('data', onTunnelOutput);
tunnel.on('exit', (code) => {
  app?.kill();
  process.exit(code ?? 1);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    app?.kill(signal);
    tunnel.kill(signal);
  });
}
