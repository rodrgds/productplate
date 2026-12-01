<p align="center">
  <img src="./static/og.png?v=2026-08-09-workbench" alt="Product Plate landing page and product workbench" width="100%" />
</p>

<h1 align="center">Product Plate</h1>

<p align="center">
  A SvelteKit and Convex starter that is ready to become your product.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/create-product-plate"><img src="https://shieldcn.dev/npm/v/create-product-plate.svg?variant=outline" alt="npm version" /></a>
  <a href="https://github.com/rodrgds/productplate/actions"><img src="https://shieldcn.dev/github/ci/rodrgds/productplate.svg?variant=outline" alt="CI status" /></a>
  <a href="./LICENSE"><img src="https://shieldcn.dev/github/license/rodrgds/productplate.svg?variant=outline" alt="MIT license" /></a>
  <a href="https://github.com/rodrgds/productplate/stargazers"><img src="https://shieldcn.dev/github/stars/rodrgds/productplate.svg?variant=outline" alt="GitHub stars" /></a>
  <br />
  <img src="https://shieldcn.dev/badge/SvelteKit-3-ff3e00.svg?logo=svelte&variant=secondary" alt="SvelteKit 3" />
  <img src="https://shieldcn.dev/badge/Svelte-5-ff3e00.svg?logo=svelte&variant=secondary" alt="Svelte 5" />
  <img src="https://shieldcn.dev/badge/Convex-realtime-ee342f.svg?logo=convex&variant=secondary" alt="Convex" />
  <img src="https://shieldcn.dev/badge/Tailwind%20CSS-4-06b6d4.svg?logo=tailwindcss&variant=secondary" alt="Tailwind CSS 4" />
  <img src="https://shieldcn.dev/badge/Bun-1.3-000000.svg?logo=bun&variant=secondary" alt="Bun" />
  <img src="https://shieldcn.dev/badge/Cloudflare-Workers-f38020.svg?logo=cloudflareworkers&variant=secondary" alt="Cloudflare Workers" />
</p>

<p align="center">
  <a href="https://productplate.pages.dev/auth/demo"><strong>Live demo</strong></a>
  ·
  <a href="./docs/tutorial.md">Tutorial</a>
  ·
  <a href="https://github.com/rodrgds/productplate/discussions">Discussions</a>
</p>

```sh
bun create product-plate my-app
```

## What you get

Auth, billing, realtime data, AI, tests and deployment that already work together, so you start on your product instead of on setup.

- **SvelteKit 3 and Svelte 5** with TypeScript, Tailwind CSS 4 and shadcn-svelte.
- **Convex** for the database, server functions, file storage and realtime updates.
- **Better Auth** with email and password, Google sign-in, password reset, onboarding and admin roles.
- **Autumn** billing on Stripe: checkout, plans, entitlements and the customer portal.
- **AI SDK 7** chat with streaming, Markdown and tool calls.
- **Cloudflare Workers** deploys with isolated Convex previews for every pull request.
- **Vitest and Playwright**, typed and validated environment variables, request IDs and a strict Content Security Policy.

## Create an app

The CLI asks three questions, then a name and a theme, and writes a lean app that contains only what your answers need.

```sh
bun create product-plate my-app
cd my-app
bunx convex dev    # creates your Convex deployment and .env.local
bun run dev        # http://localhost:5173
```

1. **Do people sign in?** No gives a landing page and waitlist. Yes adds auth, onboarding, billing, settings, support and admin.
2. **Do they work in teams?** Asked only if people sign in. Adds organizations, roles, invites, notifications and audit history.
3. **Include the AI assistant?** Asked only if people sign in. Adds AI chat, model settings, rate limits and usage-based billing.

Each answer maps to a tested combination, recorded as `profile` in `product-plate.json`:

| Sign in | Teams | AI  | Profile        |
| ------- | ----- | --- | -------------- |
| no      | no    | no  | `prelaunch`    |
| yes     | no    | no  | `solo-saas`    |
| yes     | yes   | no  | `team-saas`    |
| yes     | no    | yes | `ai-saas`      |
| yes     | yes   | yes | `team-ai-saas` |

Skip the prompts in scripts and CI with flags. `--yes` turns accounts on and teams and AI off. `--teams` and `--ai` need accounts.

```sh
bun create product-plate my-app --accounts --teams --ai --name "My Product" --theme neutral --yes
bun create product-plate my-app --no-accounts --name "My Product" --theme neutral --yes
```

`--profile <name>` still works as an alias that picks one row of the table. Do not combine it with `--accounts`, `--teams` or `--ai`.

Inside a generated app, `bun run doctor` checks provider setup and `bun run verify:launch` checks production readiness. `bunx product-plate upgrade` pulls in infrastructure updates later. The [tutorial](./docs/tutorial.md) walks from create to production.

## Run this repository

This repository is the full demo: every integration, plus showcase routes for a rich text editor, flow graph, map and 3D scene. Clone it to explore those patterns or to contribute.

```sh
git clone https://github.com/rodrgds/productplate.git
cd productplate
bun install
bunx convex dev
bun run dev
```

[`START_HERE.md`](./START_HERE.md) is a prompt for your coding agent. It asks about your product, then keeps what fits and removes the rest.

<p align="center">
  <img src="./static/screenshots/dashboard.png?v=2026-08-09-workbench" alt="Product Plate dashboard" width="100%" />
</p>

## Configuration

Copy [`.env.example`](./.env.example) to `.env.local`. `bunx convex dev` fills in `CONVEX_DEPLOYMENT` and `PUBLIC_CONVEX_URL`. Every variable the app reads is declared, validated and documented in [`src/env.ts`](./src/env.ts).

Auth, email and billing run inside Convex, so their secrets live in the Convex deployment:

```sh
bunx convex env set SITE_URL http://localhost:5173
bunx convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
```

Google sign-in, Resend email, OpenRouter AI, Autumn billing, PostHog and Sentry are optional. Each one turns on when its keys are set.

## Commands

| Command                   | What it does                                   |
| ------------------------- | ---------------------------------------------- |
| `bun run dev`             | Start SvelteKit on Cloudflare's local runtime  |
| `bunx convex dev`         | Push Convex functions as you edit them         |
| `bun run verify`          | Lint, typecheck and run unit tests             |
| `bun run test:e2e`        | Build, then run the Playwright suite           |
| `bun run build`           | Build the Worker into `.svelte-kit/cloudflare` |
| `bun run verify:profiles` | Generate and check every CLI profile           |

[Devenv](https://devenv.sh) users can run `direnv allow` once and use the same commands as `verify`, `dev` and `convex-dev`.

## Deploy

[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) deploys Convex and the Cloudflare Worker together. Pull requests get an isolated Convex preview and a Worker preview URL. Pushes to `main` go to production.

Set these on the GitHub `preview` and `production` environments:

- Secrets: `CONVEX_PREVIEW_DEPLOY_KEY`, `CONVEX_PRODUCTION_DEPLOY_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `DEMO_CREATION_SECRET`.
- Variables: `SITE_URL`, `PUBLIC_CONVEX_URL`.

PR previews are off until you set the repository variable `PREVIEW_DEPLOYS=true`.

## Project map

```text
src/routes/          Public pages, auth, API routes and the app under (app)/
src/lib/             Components, forms, email, telemetry and shared helpers
src/convex/          Schema, auth, billing, organizations, storage and crons
src/env.ts           Every environment variable, validated
packages/            The create-product-plate CLI
_template_options/   Inactive billing and marketing scaffolds
```

## License

[MIT](./LICENSE). Use it for anything, commercial or not.
