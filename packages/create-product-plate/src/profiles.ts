import {
	profiles,
	type ProductFeatures,
	type ProductProfile,
	type ProfileDefinition
} from './types.ts';

const universalCapabilities = ['landing', 'legal', 'seo', 'analytics', 'errors', 'email'];
const authenticatedCapabilities = [
	...universalCapabilities,
	'auth',
	'onboarding',
	'personal-workspace',
	'dashboard',
	'settings',
	'billing',
	'entitlements',
	'operator-users',
	'support'
];

const universalRemovePaths = [
	'.git',
	'.github',
	'.agents',
	'.codex',
	'.direnv',
	'.impeccable',
	'.mcp.json',
	'.wrangler-config',
	'node_modules',
	'.svelte-kit',
	'packages',
	'_template_options',
	'test-results',
	'playwright-report',
	'static/screenshots',
	'static/stack',
	'static/pwa-512x512.png',
	'e2e',
	'docs',
	'data',
	'dist',
	'CHANGELOG.md',
	'CONTRIBUTING.md',
	'DESIGN.md',
	'PRODUCT.md',
	'SECURITY.md',
	'opencode.json',
	'skills-lock.json',
	'src/test',
	'src/convex/security.test.ts',
	'src/routes/auth/demo',
	'src/routes/components',
	'src/routes/changelog',
	'src/routes/docs',
	'src/routes/showcase',
	'src/routes/landing-components',
	'src/routes/theme-builder',
	'src/routes/(app)/editor',
	'src/routes/(app)/flow',
	'src/routes/(app)/map',
	'src/routes/(app)/threlte',
	'src/lib/components/landing/editor',
	'src/lib/components/landing/map',
	'src/lib/components/landing/threlte',
	'src/lib/components/landing/workflow',
	'src/lib/components/editor-toolbar.svelte',
	'src/lib/theme-builder.ts',
	'src/lib/theme-builder.test.ts',
	'src/lib/demo-account.ts',
	'src/lib/demo-account.test.ts',
	'src/lib/demo-route.test.ts',
	'src/lib/showcase.ts',
	'e2e/demo.test.ts',
	'docs/scripts/capture-readme-screenshots.ts',
	'scripts/prepare-release-assets.ts',
	'scripts/verify-profiles.ts'
];

const showcaseDependencies = [
	'@threlte/core',
	'@threlte/extras',
	'@types/three',
	'@xyflow/svelte',
	'maplibre-gl',
	'prosekit',
	'three'
];

const accountRemovePaths = [
	'src/routes/api/waitlist',
	'src/convex/waitlist.ts',
	'src/convex/waitlist.test.ts',
	'scripts/waitlist-export.ts',
	'src/routes/(app)/developer',
	'src/convex/demo.ts',
	'src/convex/developer.ts'
];

const noAccountsRemovePaths = [
	'src/routes/(app)',
	'src/routes/auth',
	'src/routes/api/auth',
	'src/lib/auth-client.ts',
	'src/lib/components/app-sidebar.svelte',
	'src/lib/components/login-form.svelte',
	'src/lib/components/nav-admin.svelte',
	'src/lib/components/nav-main.svelte',
	'src/lib/components/nav-secondary.svelte',
	'src/lib/components/nav-user.svelte',
	'src/lib/components/team-switcher.svelte',
	'src/convex/accountAdmin.ts',
	'src/convex/auth.config.ts',
	'src/convex/auth.ts',
	'src/convex/autumn.ts',
	'src/convex/betterAuth',
	'src/convex/billing.ts',
	'src/convex/demo.ts',
	'src/convex/developer.ts',
	'src/convex/emails.ts',
	'src/convex/feedback.ts',
	'src/convex/lifecycle.ts',
	'src/convex/crons.ts',
	'src/convex/maintenance.ts',
	'src/convex/notifications.ts',
	'src/convex/organizations.ts',
	'src/convex/storage.ts',
	'src/convex/userProfiles.ts'
];

const noTeamsRemovePaths = [
	'src/routes/(app)/workspace',
	'src/routes/(app)/invite',
	'src/routes/(app)/admin/organizations',
	'src/lib/components/team-switcher.svelte'
];

const noAiRemovePaths = [
	'src/routes/(app)/assistant',
	'src/routes/api/chat',
	'src/lib/components/ai',
	'src/convex/chat.ts'
];

const accountDependencies = [
	'@convex-dev/better-auth',
	'@mmailaender/convex-better-auth-svelte',
	'@useautumn/convex',
	'autumn-js',
	'better-auth'
];

const aiDependencies = ['@ai-sdk/openai', '@ai-sdk/svelte', 'ai', 'streamdown-svelte'];

const teamCapabilities = [
	'organizations',
	'workspace-switching',
	'roles',
	'members',
	'invites',
	'notifications',
	'audit-history',
	'organization-billing'
];

const aiCapabilities = [
	'ai-chat',
	'model-configuration',
	'chat-rate-limits',
	'usage-counters',
	'usage-billing'
];

const profileFeatures = {
	prelaunch: { accounts: false, teams: false, ai: false },
	'solo-saas': { accounts: true, teams: false, ai: false },
	'team-saas': { accounts: true, teams: true, ai: false },
	'ai-saas': { accounts: true, teams: false, ai: true },
	'team-ai-saas': { accounts: true, teams: true, ai: true }
} as const satisfies Record<ProductProfile, ProductFeatures>;

const unique = (values: Array<string>) => [...new Set(values)];

/** Teams and the AI assistant need accounts. Throws a message the CLI shows as is. */
export function assertValidFeatures(features: ProductFeatures) {
	if (features.accounts) return;
	if (features.teams)
		throw new Error('--teams requires accounts. Remove --teams or use --accounts.');
	if (features.ai) throw new Error('--ai requires accounts. Remove --ai or use --accounts.');
}

/** The tested profile that contains exactly the chosen features. */
export function profileForFeatures(features: ProductFeatures): ProductProfile {
	assertValidFeatures(features);
	const match = profiles.find((profile) => {
		const candidate = profileFeatures[profile];
		return (
			candidate.accounts === features.accounts &&
			candidate.teams === features.teams &&
			candidate.ai === features.ai
		);
	});
	if (!match) throw new Error('No Product Plate profile matches these features.');
	return match;
}

export function featuresForProfile(profile: ProductProfile): ProductFeatures {
	return { ...profileFeatures[profile] };
}

/** A profile is the union of the features it includes. Everything else is removed. */
function defineProfile(id: ProductProfile): ProfileDefinition {
	const { accounts, teams, ai } = profileFeatures[id];
	return {
		id,
		capabilities: unique([
			...(accounts
				? authenticatedCapabilities
				: ['landing', 'waitlist', 'legal', 'seo', 'analytics', 'errors', 'email']),
			...(teams ? teamCapabilities : []),
			...(ai ? aiCapabilities : [])
		]),
		removePaths: unique([
			...universalRemovePaths,
			...(accounts ? accountRemovePaths : noAccountsRemovePaths),
			...(accounts && !teams ? noTeamsRemovePaths : []),
			...(ai ? [] : noAiRemovePaths)
		]),
		removeDependencies: unique([
			...showcaseDependencies,
			...(accounts ? [] : accountDependencies),
			...(ai ? [] : aiDependencies)
		]),
		providers: {
			data: 'convex',
			auth: accounts ? 'better-auth' : 'none',
			billing: accounts ? 'autumn' : 'none',
			email: 'resend',
			analytics: 'posthog',
			errors: 'sentry',
			hosting: 'cloudflare-workers'
		}
	};
}

export function resolveProfile(profile: ProductProfile) {
	if (!(profile in profileFeatures)) throw new Error(`Unknown Product Plate profile: ${profile}`);
	return defineProfile(profile);
}
