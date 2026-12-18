# Connecting Chowdeck in development

Chowder signs users in to Chowdeck with OAuth through the AI SDK's MCP client.
Our client id is a client metadata document (CIMD) that the web app serves at
`/oauth/client-metadata.json` on its public origin. Chowdeck fetches that URL,
and redirects back to `/connect/chowdeck/callback` on the same origin, so in
development the app must be reachable from the internet.

## Run the app on a tunnel

1. Install `cloudflared` once: `brew install cloudflared`.
2. Set `CHOWDECK_TOKEN_KEY` in `apps/server/.env` (`openssl rand -base64 32`).
   `CHOWDECK_MCP_URL` defaults to production Chowdeck.
3. Run `pnpm dev:tunnel`. It opens a Cloudflare quick tunnel to the web app,
   prints its `https://<random>.trycloudflare.com` URL, and starts the API and
   web app with `CHOWDER_PUBLIC_URL` set to it. The API is proxied through the
   tunnel, as `pnpm dev:https` does.
4. Open the printed URL, sign in to Chowder and connect Chowdeck from
   onboarding or Profile › Connected apps.

The Vite dev server sends hundreds of small files, and each one crosses the
tunnel, so pages (the Chowdeck callback included) load slowly on a phone.
`pnpm dev:tunnel --preview` builds the web app for the tunnel's URL and serves
the build instead, which loads much faster. It has no hot reload, so rerun it
after changing web code. The API still runs in watch mode.

Each run gets a new random URL, which Chowdeck sees as a new client, so you
sign in to Chowdeck (and consent) again on every run. A new quick tunnel's
address can also take minutes to resolve, or never resolve at all.

`pnpm dev:tunnel --ngrok` uses ngrok on your free static domain instead, so the
URL is live at once and Chowdeck stays connected across runs. Claim the domain
at dashboard.ngrok.com/domains, sign ngrok in (`ngrok config add-authtoken
<token>`), and set `CHOWDER_NGROK_DOMAIN` to the domain, e.g. in `~/.zshrc`. It
works with `--preview` too. ngrok's free plan shows a warning page on a
browser's first visit: tap Visit Site.

## Settings

| Variable | Where | What |
| --- | --- | --- |
| `CHOWDECK_MCP_URL` | API | Chowdeck's MCP server. `https://api.chowdeck.com/mcp` until a sandbox account is provisioned. A grant from one environment doesn't count in the other |
| `CHOWDECK_TOKEN_KEY` | API | 32 random bytes, base64. Encrypts users' Chowdeck tokens at rest. Changing it signs everyone out of Chowdeck |
| `CHOWDER_PUBLIC_URL` | API and web build | The web app's public origin, e.g. `https://chowder.chukwuemelie.com`. The web build writes the CIMD for it; the API signs in with the same client id |

## Testing a reconnect

Set `grantExpiresAt` on your `chowdeck-connections` record to a past date.
Profile shows "Chowdeck · Reconnect", and the next Chowdeck call asks you to
sign in again. Status is read from the database alone, so this needs no call
to Chowdeck.
