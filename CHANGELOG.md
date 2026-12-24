# Changelog

All notable changes to Product Plate will be documented in this file.

Product Plate follows semantic versioning while it is useful for template consumers. Before `v1.0.0`, breaking changes can still happen, but they should be called out clearly in release notes.

## [Unreleased]

### Fixed

- Opening the public demo no longer sends a verification email to the made-up demo address, which always bounced.

## [2.1.0] - 2026-12-08

### Added

- Stack icons on the landing page ("Built with" strip) and in the `#stack` section, with dark-mode support for monochrome marks.
- Validated same-origin `?next=` return-path handling across protected route redirects, sign-in, sign-up, and onboarding.
- Shared `AppPageHeader` component across authenticated app routes.

### Changed

- Simplified the dashboard and in-app copy across Workspace, Billing, Developer, Settings, Onboarding, Assistant, and the 3D scene while keeping `/theme-builder` in the demo.
- Removed the standalone `/components` landing gallery, 23 gallery-only landing components, 53 unused AI UI files, `nav-admin.svelte`, `nav-secondary.svelte`, and unused `simple-icons`.
- Updated dependencies across the root app and `create-product-plate` (SvelteKit 3.5, Svelte 5.60, Vite 8.4, AI SDK 7.1, Better Auth 1.7.30, Convex 1.51.1, bits-ui 2.24, `@types/node` 26, TypeScript 6.0.3 in the CLI, and `ws` 8.23.1 override for `GHSA-37g9-w4hg-h9qr`).

### Fixed

- Eliminated SSR and hydration UI flickers in the protected app shell, sidebar, dashboard, settings, workspace, developer, billing, theme builder, and public navigation by seeding `createSvelteAuthClient` with server auth state and guarding live Convex queries until auth attaches.
- Generated profiles now reuse the CSP-hashed color-scheme script, hide the sidebar during onboarding, seed auth and profile state from SSR, and include `TeamSwitcher` on team profiles.
- Full-navigation sign-out resets root auth state immediately, and switching workspaces invalidates server billing data.

## [2.0.0] - 2026-12-01

### Breaking

- SvelteKit 3, Vite 8 and TypeScript 6. Config moved from `svelte.config.js` into `vite.config.ts`, `$lib` became `#lib`, and environment variables are declared in `src/env.ts`.
- Deploys target Cloudflare Workers instead of Pages, because `@sveltejs/adapter-cloudflare` 9 dropped Pages. Generated apps record `hosting: "cloudflare-workers"`, and `product-plate upgrade` rewrites older manifests.
- The opt-in PWA and its `ENABLE_PWA` flag are gone.
- The Drizzle data scaffold is gone. Convex is the only data layer.
- `bun create product-plate --yes` now creates a `solo-saas` app with accounts on and teams and AI off.

### Added

- The CLI asks whether people sign in, work in teams, and use the AI assistant, then picks the tested profile that matches. Flags `--accounts`, `--teams` and `--ai` do the same in scripts, and `--profile` still works as an alias.
- A `team-ai-saas` profile with organizations and the AI assistant together, verified in CI with the other four.
- Theme builder undo, hue-ordered swatches and a phone preview.
- The sidebar and dashboard group links into Workspace and Examples.

### Changed

- Better Auth 1.7, @convex-dev/better-auth 0.13, AI SDK 7, superforms 3 on zod 4, Sentry 11, Uppy 6, @xyflow/svelte 2, MapLibre 6, Vitest 5, oxlint 1.96 and oxfmt 0.81.
- Sentry opts out of every default data collection setting.
- The theme builder has compact controls and a smaller preview, and the landing page and component gallery are shorter.
- Unit tests run in node by default and finish in about a fifth of the time.
- Every shadcn-svelte component is on the latest registry version.
- The live demo moved to https://productplate.kraktoos.workers.dev.
- A theme builder preset applies site-wide only after the visitor opts in, and its font now reaches the page body.
- Billing shows Autumn plans and workspace limits as separate sources.

### Fixed

- The first page after sign-up, after an OAuth callback, or after the Convex JWT expired redirected signed-in users to sign-in.
- The CSP blocked three inline head scripts, so the page stayed hidden until hydration and dark mode flashed light first.
- `bun audit` reports no vulnerabilities, with ten targeted overrides instead of eighteen pins.
- The demo and chat routes no longer show raw Convex errors. Rate limits are structured errors that map to HTTP 429.
- The editor no longer crashes on duplicate ProseMirror packages, and the map runs on MapLibre 6 through a Svelte attachment instead of `svelte-maplibre-gl`, with keyless OpenFreeMap tiles.
- Light-mode contrast on the landing page and pricing cards meets WCAG AA, and the mobile pricing matrix no longer nests buttons.
- Accent text and badges derive contrast-safe signal tokens from the theme accent.
- Removing a workspace member or revoking an invite asks for confirmation, role changes are staged, and errors show inline.
- App errors show readable messages instead of raw Convex prefixes.
- Settings tabs deep-link, and the feedback form uses the shadcn select.
- Sign-in, sign-up and password reset can submit only after the page loads its scripts, and fall back to POST. Before, an early submit put the password in the URL and dropped the reset token.

## [1.1.0] - 2026-08-09

### Added

- A local `verify:profiles` command that generates and verifies release profiles sequentially.
- A Commander and Clack initializer flow with strict non-interactive defaults, plus profile-aware managed upgrades with backups and rollback.

### Fixed

- README screenshot capture now reuses its local onboarding session and refuses remote account creation unless explicitly allowed.
- Generated projects now preserve license attribution, remove starter social artwork, clean temporary downloads, and retain source when optional finishing steps fail.
- Managed upgrades now validate release schemas, product profiles, checksums, paths, and symlink ancestry before changing project files.
- Generated deployment workflows now create missing Pages projects, provision profile-specific Cloudflare and Convex runtime values, use the deployed preview origin, validate the email sender, and check runtime readiness before reporting success.
- Release automation now uploads and verifies GitHub assets before publishing npm, while separate legacy and profile-aware upgrade manifests keep existing clients safe.
- The dashboard now reports live account and workspace state instead of static sample metrics, with corrected route landmarks, navigation state, and async action feedback.
- Generated dependency pruning now ignores documentation examples, keeps evidence-backed tooling, and removes stale PWA type references.
- Dependency audits now resolve fixed releases of `brace-expansion`, `fast-uri`, `js-yaml`, `nanoid`, `postcss`, and `undici`.

### Changed

- Devenv and CI now use Bun 1.3.13 from the pinned nixpkgs package on supported Linux and macOS systems.
- Confirmed dead dashboard, chart, table, navigation, attachment, screenshot, workflow, and duplicate PWA assets were removed. Optional Mist marketing sections now live under `_template_options/`.
- ESLint now uses one flat configuration and checks active UI primitives instead of ignoring them.

## [1.0.0]

### Added

- Safe `product-plate upgrade --check` and `--apply` support for unchanged generator-managed infrastructure.
- Release assets with archive checksums, provenance, migration notes, tag and package version checks, and GitHub release automation.
- A create-to-production tutorial, GitHub Discussions support path, and repository-backed reviewed showcase.

### Changed

- The README now leads with `bun create product-plate`; direct cloning is reserved for contributors and full-demo inspection.
- Stable releases require all four generated profiles to pass frozen install, lint, typecheck, unit, audit, build, and browser smoke gates.

## [0.4.0]

### Added

- Consent-gated PostHog telemetry with a typed event contract and no-op behavior when unconfigured.
- Optional Sentry integration with credential and user-content scrubbing, Git SHA tags, request IDs, and support actions.
- mdsvex content, typed metadata, generated sitemap, robots, RSS, article schema, and noindex behavior for empty content.
- One typed email renderer and delivery service covering verification, reset, email change, welcome, invite, waitlist, and subscription messages.
- Production email verification controls, password-reset session revocation, explicit Better Auth rate limits, and an optional disabled magic-link recipe.
- Authenticated feedback storage and operator status management with `SUPPORT_EMAIL` as the universal fallback.

## [0.3.0]

### Added

- Profile-aware `doctor`, JSON output, strict production checks, live checks, and `verify:launch`.
- One build-first deployment workflow for isolated Convex previews, production Convex, Cloudflare Pages, public smoke tests, summaries, and rollback guidance.

## [0.2.0]

### Added

- The `create-product-plate` Bun package and fixed `prelaunch`, `solo-saas`, `team-saas`, and `ai-saas` profiles.
- Typed capability resolution, safe destination handling, tagged archive checksums, identity and metadata rewrites, secure local secrets, dependency pruning, and `product-plate.json`.
- A real Convex waitlist with normalized idempotent subscriptions, hashed requester fingerprints, bounded rate limits, signed unsubscribe links, optional Resend delivery, and secret-based export.
- A generated-profile CI matrix covering every fixed profile.

## Full demo foundation

### Added

- Workspace and organization model with members, invites, entitlements, notifications, API keys, audit logs, and usage counters.
- Public docs, blog, changelog, legal starter pages, and theme builder.
- Request IDs, default security headers, and optional request logging.
- Expanded `START_HERE.md` coverage for workspaces, developer surfaces, admin/operator surfaces, docs cleanup, screenshots, and theme builder cleanup.
- Non-mutating browser smoke coverage in the code-quality workflow.
- Automated disposable-demo expiration, account cleanup, and operational-data retention.
- Ten reusable SaaS landing sections spanning product storytelling, proof, trust, ROI, and migration.

### Changed

- Workspace selection is explicit and onboarding creates the workspace name entered by the user.
- Billing and entitlements are scoped to the active organization and restricted to workspace administrators.
- Webhooks remain inactive compatibility storage until a real signed delivery pipeline is selected.
- PWA generation is opt-in and avoids precaching authenticated product routes.
- Public changelog content now comes directly from this file.

### Fixed

- Account deletion now blocks unsafe owner removal and cleans related application data.
- Protected, auth, placeholder legal, and empty blog routes now publish appropriate indexing directives.
- The sitemap contains only truthful, indexable public routes.

## [0.1.0] - 2026-06-25

### Added

- Initial public release of Product Plate as an open-source SvelteKit SaaS starter.
- SvelteKit 2, Svelte 5, TypeScript, Tailwind CSS v4, shadcn-svelte, Bun, and Cloudflare Pages setup.
- Convex backend with realtime queries, typed functions, storage patterns, and server-side auth helpers.
- Better Auth email/password flow, Google OAuth wiring, forgot-password and reset-password screens.
- Protected app shell with dashboard, settings, profile, billing, admin users, assistant, editor, graph, and 3D demo routes.
- Autumn billing integration backed by Stripe, with product cards, checkout, and billing portal hooks.
- AI assistant route using the Vercel AI SDK with streaming, Markdown rendering, suggestions, and tool patterns.
- Hosted disposable demo-account entrypoint at `/auth/demo` for public evaluation.
- Landing page, reusable landing component gallery, README screenshots, PWA setup, and deployment wiring.
- `START_HERE.md` kickstart prompt for turning the starter into a real product with an AI coding agent.
- Inactive `_template_options` scaffolds for alternate billing and data choices.
- Vitest, Playwright, ESLint, Prettier, Svelte diagnostics, and a Cloudflare Pages GitHub Actions workflow.

### Notes

- This is a `v0.1` starter release, not a locked API or framework contract.
- The default stack is Convex, Better Auth, Autumn, SvelteKit, Tailwind CSS v4, shadcn-svelte, Bun, and Cloudflare Pages.
- Planned follow-up work includes project creation CLI, Drizzle/Postgres/SQLite options, Polar support, and stronger SEO defaults.
