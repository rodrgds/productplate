# From create to production

## 1. Create the app

```sh
bun create product-plate my-app
cd my-app
```

The CLI asks three questions: do people sign in, do they work in teams, and do you want the AI assistant. Answer yes only to what the first paid or validated product loop needs. Without accounts you get `prelaunch`. With accounts you get `solo-saas`, `team-saas` (teams), `ai-saas` (AI assistant), or `team-ai-saas` (both). The generated `product-plate.json` records the result.

## 2. Run locally

```sh
bun convex dev
bun run dev
```

The generator installs with Bun, writes ignored local secrets, and keeps Devenv optional. Follow the generated `START_HERE.md` to replace the starter identity and first screen with the real product loop.

## 3. Configure selected providers

Copy values from `.env.example` into `.env.local`. Configure only providers named in `product-plate.json`. PostHog and Sentry stay disabled locally until their public keys are present. Production strict checks require real PostHog and Sentry values. Production auth profiles also require Resend delivery and `AUTH_REQUIRE_EMAIL_VERIFICATION=true`.

Check progress without exposing secret values:

```sh
bun run doctor
bun run doctor -- --json
```

## 4. Open a preview

Create protected GitHub environments named `preview` and `production`. In each environment, add an environment-specific `CONVEX_DEPLOY_KEY`, Cloudflare credentials, `RESEND_API_KEY`, and the provider secrets named in the generated README. The preview key must be a Convex preview deploy key; the production key must target production.

Set the production `SITE_URL`, `PUBLIC_POSTHOG_KEY`, `PUBLIC_SENTRY_DSN`, `SUPPORT_EMAIL`, and a real sender such as `Product <mail@your-domain.com>` in `TRANSACTIONAL_EMAIL_FROM`. Set `PUBLIC_POSTHOG_HOST` when the project does not use PostHog's default host.

A pull request creates or reuses its branch-scoped Convex preview, builds against it, and uploads the Worker as a preview version at a `pr-<number>` alias URL. That URL is used for auth and smoke checks. Preview data never touches production.

## 5. Launch

Replace legal placeholders, publish or unlink the empty blog, and set `product.productionUrl` in `product-plate.json` to the same final HTTPS origin as the production `SITE_URL`. Then run:

```sh
bun run verify:launch
```

Migrate Convex schemas with widen-migrate-narrow because the backend activates before the new Cloudflare artifact. Merging to `main` builds first, deploys Convex, deploys the same build as the production Worker with `wrangler deploy`, and records the URL, Git SHA, smoke result, and rollback command (`bunx wrangler rollback`).

## 6. Keep infrastructure current

```sh
bunx product-plate upgrade --check
bunx product-plate upgrade --apply
```

Upgrade applies only unchanged generator-managed infrastructure. Modified product files and conflicted infrastructure are left untouched with manual migration instructions.

Ask questions and share finished products in [GitHub Discussions](https://github.com/rodrgds/productplate/discussions).
