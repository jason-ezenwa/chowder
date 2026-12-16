// `pnpm dev:tunnel`: runs the app behind a Cloudflare quick tunnel, so Chowdeck can
// fetch our client metadata and redirect back after sign-in. Each run gets a new
// random URL, which is a new Chowdeck client, so sign in to Chowdeck again.
// Needs `cloudflared` installed (brew install cloudflared).
import { spawn } from 'node:child_process';

// An IPv4 address, not localhost: macOS can resolve localhost to ::1 for one side
// and 127.0.0.1 for the other, which shows as a 502 through the tunnel.
const WEB_DEV_URL = 'http://127.0.0.1:5173';
const TUNNEL_URL_PATTERN = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;
// Vite's and Nest's lines once the web app and the API are up.
const READY_PATTERNS = [/ready in/, /Application listening/];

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

  const banner = `\nChowder is on ${url}\n`;
  console.log(banner);

  // Streamed, not Turbo's full-screen UI, which clears the banner away. Said
  // again as the web app and the API come up, so it sits near the bottom.
  app = spawn('pnpm', ['turbo', 'run', 'dev', '--ui=stream'], {
    stdio: ['inherit', 'pipe', 'pipe'],
    env: {
      ...process.env,
      FORCE_COLOR: '1',
      CHOWDER_DEV_TUNNEL: '1',
      CHOWDER_PUBLIC_URL: url,
    },
  });

  const pending = new Set(READY_PATTERNS);
  const relay = (target) => (data) => {
    target.write(data);
    for (const pattern of pending) {
      if (pattern.test(data.toString())) {
        pending.delete(pattern);
        console.log(banner);
      }
    }
  };
  app.stdout.on('data', relay(process.stdout));
  app.stderr.on('data', relay(process.stderr));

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
