// `pnpm dev:tunnel`: runs the app behind a Cloudflare quick tunnel, so Chowdeck can
// fetch our client metadata and redirect back after sign-in. Each run gets a new
// random URL, which is a new Chowdeck client, so sign in to Chowdeck again.
// Needs `cloudflared` installed (brew install cloudflared).
//
// `pnpm dev:tunnel --ngrok` uses ngrok on your free static domain instead (set
// CHOWDER_NGROK_DOMAIN, e.g. in ~/.zshrc). The URL never changes, so it is live at once
// and Chowdeck stays signed in across runs. Needs ngrok installed and signed in.
//
// `pnpm dev:tunnel --preview` serves a production build of the web app instead of the
// Vite dev server: far fewer requests through the tunnel, so pages load much faster,
// but no hot reload. Rerun it after changing web code.
import { spawn } from 'node:child_process';

const PREVIEW = process.argv.includes('--preview');
const NGROK = process.argv.includes('--ngrok');
const NGROK_DOMAIN = process.env.CHOWDER_NGROK_DOMAIN?.replace(/^https?:\/\//, '').replace(/\/$/, '');

if (NGROK && !NGROK_DOMAIN) {
  console.error('Set CHOWDER_NGROK_DOMAIN to your ngrok static domain (dashboard.ngrok.com/domains).');
  process.exit(1);
}

// An IPv4 address, not localhost: macOS can resolve localhost to ::1 for one side
// and 127.0.0.1 for the other, which shows as a 502 through the tunnel.
const WEB_URL = 'http://127.0.0.1:5173';
const TUNNEL_URL_PATTERN = NGROK ? /"started tunnel"/ : /https:\/\/[a-z0-9-]+\.trycloudflare\.com/;
// Lines from Vite (dev and preview) and Nest once the web app and the API are up.
const READY_PATTERNS = [/ready in|Local:/, /Application listening/];
// Logged once the tunnel is live: cloudflared's first edge connection, or ngrok's
// tunnel starting on the static domain.
const CONNECTED_PATTERN = NGROK ? /"started tunnel"/ : /Registered tunnel connection/;

// HTTP/2, not cloudflared's default QUIC: many networks block QUIC's UDP, and then the
// tunnel never connects although cloudflared has already printed its URL.
const tunnel = NGROK
  ? spawn('ngrok', ['http', WEB_URL, '--url', `https://${NGROK_DOMAIN}`, '--log', 'stdout', '--log-format', 'json'], {
      stdio: ['ignore', 'pipe', 'pipe'],
    })
  : spawn('cloudflared', ['tunnel', '--protocol', 'http2', '--url', WEB_URL], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });

tunnel.on('error', () => {
  console.error(
    NGROK
      ? 'Could not start ngrok. Install it with: brew install ngrok'
      : 'Could not start cloudflared. Install it with: brew install cloudflared',
  );
  process.exit(1);
});

const children = new Set();
let started = false;
// Set once cloudflared registers a connection; until then the banner stays hidden.
let connected = false;
let banner = null;

function stopAll(signal) {
  for (const child of children) child.kill(signal);
  tunnel.kill(signal);
}

// Streamed, not Turbo's full-screen UI, which clears the banner away. The banner is
// said again as the web app and the API come up, so it sits near the bottom.
function run(args, env, { pending }) {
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
        if (connected) console.log(banner);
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
  banner = `\nChowder is on ${url}\n`;
  if (connected) console.log(banner);
  else console.log('\nWaiting for the tunnel to connect before showing its address…\n');

  const env = { CHOWDER_DEV_TUNNEL: '1', CHOWDER_PUBLIC_URL: url };
  const pending = new Set(READY_PATTERNS);

  if (!PREVIEW) {
    untilExit(run(['turbo', 'run', 'dev', '--ui=stream'], env, { pending }));
    return;
  }

  // The build bakes in the tunnel's URL, so it runs after the tunnel is up.
  console.log('Building the web app for the tunnel…\n');
  const build = run(['turbo', 'run', 'build', '--filter=web', '--ui=stream'], env, { pending: new Set() });
  build.on('exit', (code) => {
    children.delete(build);
    if (code !== 0) {
      stopAll();
      process.exit(code ?? 1);
    }

    untilExit(run(['turbo', 'run', 'dev', '--filter=server', '--ui=stream'], env, { pending }));
    untilExit(run(['--filter', 'web', 'preview'], env, { pending }));
  });
}

// The tunnel's own lines worth seeing: errors, and the tunnel coming up.
const TUNNEL_LOG_PATTERN = NGROK
  ? /"lvl":"(eror|crit)"|"started tunnel"|ERR_NGROK/
  : /\bERR\b|error|failed|Registered tunnel connection|429/i;

// cloudflared prints the tunnel's URL to stderr once it is up; ngrok's is the static domain.
function onTunnelOutput(chunk) {
  for (const line of chunk.toString().split('\n')) {
    if (TUNNEL_LOG_PATTERN.test(line)) console.log(`[tunnel] ${line.trim()}`);
  }

  if (!connected && CONNECTED_PATTERN.test(chunk.toString())) {
    connected = true;
    if (banner) console.log(banner);
  }

  const match = chunk.toString().match(TUNNEL_URL_PATTERN)?.[0];
  const url = NGROK && match ? `https://${NGROK_DOMAIN}` : match;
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
