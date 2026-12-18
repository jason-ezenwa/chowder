# Chowder

**Stop thinking about what to eat.** Chowder plans your meals around your
tastes, then places the orders for you on your Chowdeck account.

**[Try it at chowder.chukwuemelie.com](https://chowder.chukwuemelie.com)**

![Three Chowder posters: "Stop thinking about what to eat." over the chat's opening screen, "Weekly meal plans." over a week of lunches planned under ₦25k, and "From craving to doorstep." over an order confirmation and live tracking](docs/images/posters.jpg)

## What it does

No one likes thinking about what to eat every day. With Chowder, you get
weekly meal plans, so you don't have to worry about lunch. Simply ask Chowder
for your meal plan, and it helps you figure it out and places the orders for
you on your Chowdeck account. Connect your Chowdeck account, fund your
Chowdeck wallet, and you're good to go.

## How it is built

- **An agent on your own Chowdeck account.** You connect Chowdeck through its
  MCP server over OAuth, and the agent works through typed tools to search
  restaurants, read menus, build carts and quote orders.
- **Nothing is ordered until you confirm.** Placing an order shows a
  confirmation card, and the order goes through only when you tap Confirm.
- **Picks around your tastes.** What you eat, what to leave out and what you
  usually spend on a meal shape every pick and every plan.

## Stack

| Workspace | What it is |
| --- | --- |
| `apps/server` | NestJS API on MongoDB (Mongoose), Better Auth for email and password sign-in, Claude through the Vercel AI SDK, Chowdeck through its MCP server, Resend for email |
| `apps/web` | React 19 + Vite single-page app, styled with Tailwind v4 and shadcn components |
| `apps/e2e` | Playwright browser tests against the whole stack |
| `packages/contracts` | Types, constants and schemas shared by the web app and the server (`@chowder/contracts`), including the app config |
| `packages/lint-rules` | Custom lint rules both apps load through oxlint |

It is a pnpm + Turborepo monorepo. The web app is on Cloudflare Pages and the
API on Render, both deployed once CI passes.

## Running locally

1. Start a MongoDB replica set (Better Auth writes inside transactions, which
   need one). `scripts/local-mongo.sh start` runs one for this checkout alone.
2. Copy `apps/server/.env.example` to `apps/server/.env` and
   `apps/web/.env.example` to `apps/web/.env`. Uploads need the R2
   variables; see [docs/r2-setup.md](docs/r2-setup.md).
3. `pnpm install`, then `pnpm --filter server migrate:up` and
   `pnpm --filter server seed`.
4. `pnpm dev` applies any pending migrations, then starts the API on
   `http://localhost:3000` and the web app on `http://localhost:5173`.

In a Claude cloud session, `pnpm dev:claude:cloud` does all of this for you.
See [AGENTS.md](AGENTS.md).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Pending migrations, then server and web app in watch mode |
| `pnpm dev:tunnel` | The same, behind a Cloudflare quick tunnel, so you can connect Chowdeck. Add `--preview` to serve a build, which loads faster on a phone, and `--ngrok` to use your ngrok static domain. See [docs/chowdeck-dev.md](docs/chowdeck-dev.md) |
| `pnpm dev:https` | The same, with the web app on HTTPS across your network and the API proxied through it, to test on a phone (Safari only allows dictation on HTTPS). Open the Network address and accept the certificate warning once |
| `pnpm build` | Build every workspace |
| `pnpm lint` | oxlint in every workspace |
| `pnpm test` | Unit tests in every workspace |
| `pnpm test:integration` | Integration tests in every workspace |
| `pnpm test:e2e` | Browser tests: builds and starts the whole stack, then runs Playwright |

Each also runs per app, for example `pnpm --filter server test:integration`.

## Testing

Unit and integration tests run separately with Vitest, so `test` stays fast
and never needs a database.

Integration tests live in an `__integration__/` folder inside the module they
cover, next to that module's fixtures.

| App | File name | Runs against |
| --- | --- | --- |
| `apps/server` | `__integration__/*.integration.spec.ts` | The full Nest app on an in-memory MongoDB replica set, with the real migrations applied |
| `apps/web` | `__integration__/*.integration.test.tsx` | jsdom and the real route tree, with the API mocked by MSW |
| `apps/e2e` | `tests/*.spec.ts` | Chromium against the built web app and API on an in-memory MongoDB, with Anthropic and Resend faked at the network layer (`fake-apis.mjs`), so no keys are needed |

CI runs the browser test in `browser-test.yml`.

The shared harness:

- `apps/server/test/integration/`: `global-setup.mts` starts MongoDB once per
  run and applies the migrations, `setup.ts` empties the database after every
  test (so seed in `beforeEach`), and `createTestApp()` boots the app. Assert
  on stored data with `getTestDatabase()`.
- `apps/web/src/test/integration/`: the MSW server and its baseline handlers.
  Override one for a single test with `server.use(...)`. A request with no
  handler fails the test. `renderRoute(path)` renders the app at a path and
  `signInAs()` serves a session.

`apps/server/src/test-utils/mock-of-type.ts` builds typed partial mocks
(`mockOfType<T>(...)`) in place of `as any`.

## Database indexes

Indexes are created in migrations (`apps/server/migrations`, run with
`migrate-mongo`), never in schema decorators.

## Lint rules

Both apps lint with oxlint. The custom rules in `packages/lint-rules` load
through oxlint's JS plugin support and are addressed as `local/<rule-name>`.
See that package's README for which app runs which rule.

## Design system

The web app's tokens live in `apps/web/src/index.css` (the brand's colours and
typeface in `apps/web/src/brand.css`) and every primitive is
shown on the `/design-system` page of the dev server. See
[apps/web/AGENTS.md](apps/web/AGENTS.md) for how to build UI with them.

## Settings worth knowing

Choices that shape how Chowder runs, and where to change them.

| Choice | Value | Where |
| --- | --- | --- |
| CI deploys | Web on Cloudflare Pages through `wrangler` (project `chowder`) once checks pass; API on Render, which deploys after checks pass | `.github/workflows/web.yml`, [docs/web-deploy.md](docs/web-deploy.md) |
| Usage caps | One chat per user; 300 user messages per UTC month | `SESSION_LIMITS` in `packages/contracts/src/sessions.ts` |
| Rate limits | Sign-up, verification resends and password resets: 3 per 15 minutes per IP | `apps/server/src/lib/auth-rate-limit.constants.ts` |
| Client IP | Read from the header named by `TRUSTED_CLIENT_IP_HEADER` (`cf-connecting-ip` on Render) | `apps/server/src/lib/client-ip` |
| Compaction | Claude summarises the history at 100,000 input tokens | `COMPACTION_TRIGGER_TOKENS` and `COMPACTION_INSTRUCTIONS` in `agent.constants.ts` |
| Models | `claude-haiku-5-5` at medium effort, up to 10 steps a turn | `AGENT_MODEL`, `AGENT_EFFORT`, `AGENT_MAX_STEPS` in `agent.constants.ts` |
| Model disclosure | The agent may say it is built on Anthropic's technology only when asked | `AGENT_PERSONA` in `app-config.ts` |
| Tastes | Diets, things to leave out and a usual spend per meal (₦3k, ₦5k, ₦8k or any) | `packages/contracts/src/profile.ts` |
| Uploads | Groundwork only: a photo purpose (PNG or JPEG up to 5 MB) in Cloudflare R2, which nothing uploads yet | `UPLOAD_PURPOSES` in `packages/contracts/src/uploads.ts`, [docs/r2-setup.md](docs/r2-setup.md) |
| Chowdeck | Users connect their own Chowdeck account through its MCP server (OAuth with a CIMD client id). Production Chowdeck until a sandbox account exists | `CHOWDECK_MCP_URL`, `CHOWDECK_TOKEN_KEY`, `CHOWDER_PUBLIC_URL`; [docs/chowdeck-dev.md](docs/chowdeck-dev.md) |
| Email | Resend, from `APP_CONFIG.email.from` (`noreply@chowder.chukwuemelie.com`, a domain verified in Resend); `EMAIL_FROM` overrides it. Strict verification: no session until verified | `apps/server/src/lib/email`, `apps/server/src/lib/auth.ts` |

## License

[AGPL-3.0](LICENSE).

Geist comes from Fontsource under the SIL Open Font License.
