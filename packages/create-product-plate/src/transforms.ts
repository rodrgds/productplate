import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { featuresForProfile } from './profiles.ts';
import type { ProductPlateManifest } from './types.ts';

async function write(destination: string, relativePath: string, content: string) {
	const target = join(destination, relativePath);
	await mkdir(dirname(target), { recursive: true });
	await writeFile(target, content);
}

function constants(manifest: ProductPlateManifest) {
	const url = manifest.product.productionUrl ?? `https://${manifest.product.slug}.example.com`;
	return `export const APP_NAME = ${JSON.stringify(manifest.product.name)};
export const APP_LEGAL_NAME = APP_NAME;
export const APP_YEAR = ${new Date().getFullYear()};
export const APP_URL = ${JSON.stringify(url)};
export const APP_DESCRIPTION = ${JSON.stringify(manifest.product.description)};
export const APP_TAGLINE = ${JSON.stringify(manifest.product.description)};
export const APP_SOCIAL_TITLE = ${JSON.stringify(manifest.product.name)};
export const APP_SOCIAL_DESCRIPTION = APP_DESCRIPTION;
export const APP_KEYWORDS = [${JSON.stringify(manifest.product.name)}, 'SvelteKit', 'Convex'] as const;
export const APP_OG_IMAGE_PATH = '/og.svg';
export const APP_OG_IMAGE_URL = \`\${APP_URL}\${APP_OG_IMAGE_PATH}\`;
export const APP_TWITTER_CARD = 'summary_large_image';
export const DEFAULT_LOGO_PATH = '/favicon.svg';
export const APP_THEME_COLOR = '#181817';
`;
}

function rootLayoutServer(authenticated: boolean) {
	return `import { SUPPORT_EMAIL } from '$app/env/private';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	supportEmail: SUPPORT_EMAIL ?? null,
	requestId: locals.requestId ?? null${authenticated ? ',\n\tisAuthenticated: Boolean(locals.token)' : ''}
});
`;
}

function rootLayout(authenticated: boolean) {
	return `<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { ModeWatcher } from 'mode-watcher';
	import AnalyticsConsent from '#lib/components/analytics-consent.svelte';
	import { colorSchemeScript } from '#lib/color-scheme.ts';
	import { APP_KEYWORDS, APP_NAME, APP_OG_IMAGE_URL, APP_THEME_COLOR, APP_TWITTER_CARD } from '#lib/constants.ts';
${authenticated ? "\timport { createSvelteAuthClient } from '@mmailaender/convex-better-auth-svelte/svelte';\n\timport { authClient } from '#lib/auth-client.ts';\n\timport type { Snippet } from 'svelte';\n\timport type { LayoutData } from './$types';\n\n\tlet { data, children }: { data: LayoutData; children: Snippet } = $props();\n\tcreateSvelteAuthClient({ authClient, getServerState: () => ({ isAuthenticated: data.isAuthenticated }) });\n" : '\tlet { children } = $props();\n'}
</script>

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- static script, allowed by CSP hash -->
	{@html \`<script>\${colorSchemeScript}</\` + 'script>'}
	<meta name="keywords" content={APP_KEYWORDS.join(', ')} />
	<meta name="application-name" content={APP_NAME} />
	<meta name="theme-color" content={APP_THEME_COLOR} />
	<link rel="icon" href={favicon} />
	<meta property="og:site_name" content={APP_NAME} />
	<meta property="og:image" content={APP_OG_IMAGE_URL} />
	<meta name="twitter:card" content={APP_TWITTER_CARD} />
</svelte:head>

<ModeWatcher disableHeadScriptInjection />
<AnalyticsConsent />
{@render children?.()}
`;
}

function landingPage(manifest: ProductPlateManifest) {
	const authenticated = manifest.providers.auth === 'better-auth';
	return `<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AppLogo from '#lib/components/app-logo.svelte';
	import Seo from '#lib/components/seo.svelte';
${authenticated ? "\timport { getBrowserTelemetry } from '#lib/telemetry-browser.ts';\n" : ''}
${authenticated ? '' : "\timport WaitlistForm from '#lib/components/waitlist-form.svelte';\n"}
	import { APP_DESCRIPTION, APP_NAME, APP_URL } from '#lib/constants.ts';
	const schema = {
		'@context': 'https://schema.org',
		'@graph': [
			{ '@type': 'WebSite', name: APP_NAME, url: APP_URL },
			{ '@type': 'Organization', name: APP_NAME, url: APP_URL }
		]
	};
${authenticated ? "\tfunction captureCta() { getBrowserTelemetry().capture('landing_cta_clicked', { path: location.pathname, source: 'hero' }); }\n" : ''}
</script>

<Seo title={APP_NAME} description={APP_DESCRIPTION} canonical={APP_URL} {schema} />

<main class="min-h-screen bg-background text-foreground">
	<nav class="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
		<a href={resolve('/')} class="flex items-center gap-3 font-semibold"><AppLogo class="size-8 rounded-lg" />{APP_NAME}</a>
		<div class="flex items-center gap-4 text-sm">
			<a href={resolve('/legal/privacy')}>Privacy</a>
			<a href={resolve('/legal/terms')}>Terms</a>
			{#if page.data.supportEmail}<a href={'mailto:' + page.data.supportEmail}>Contact</a>{/if}
		</div>
	</nav>
	<section class="mx-auto max-w-6xl px-6 py-24 sm:py-32">
		<p class="text-sm font-medium text-primary">${authenticated ? 'Now available' : 'Launching soon'}</p>
		<h1 class="mt-5 max-w-4xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">{APP_NAME}</h1>
		<p class="mt-6 max-w-2xl text-xl leading-8 text-muted-foreground">{APP_DESCRIPTION}</p>
		<div class="mt-9">
			${authenticated ? '<a href={resolve(\'/auth/sign-up\')} onclick={captureCta} class="inline-flex h-11 items-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground">Create account</a>' : '<WaitlistForm />'}
		</div>
	</section>
</main>
`;
}

function dashboardPage() {
	return `<script lang="ts">
	import { api } from '#convex/_generated/api.js';
	import { useQuery } from 'convex-svelte';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
	const currentUserQuery = useQuery(api.auth.getCurrentUser, {});
	const profileQuery = useQuery(api.userProfiles.getCurrent, {});
	let isLiveReady = $derived(Boolean(currentUserQuery.data));
	let profile = $derived(isLiveReady && profileQuery.data !== undefined ? profileQuery.data : data.profile);
	let displayName = $derived(profile?.displayName || data.currentUser.name);
</script>

<svelte:head><title>Dashboard</title><meta name="robots" content="noindex,nofollow" /></svelte:head>
<header class="flex h-16 shrink-0 items-center gap-2 border-b">
	<div class="flex w-full min-w-0 items-center gap-1 px-4 lg:gap-2 lg:px-6">
		<Sidebar.Trigger class="-ml-1" />
		<Separator orientation="vertical" class="mx-2 data-[orientation=vertical]:h-4" />
		<h1 class="text-base font-medium">Dashboard</h1>
	</div>
</header>
<main class="p-6 md:p-10">
	<h2 class="text-3xl font-semibold">Welcome{#if displayName}, {displayName}{/if}</h2>
	<p class="mt-3 max-w-2xl text-muted-foreground">Connect your first real product action here. This profile does not include sample metrics or fake activity.</p>
</main>
`;
}

function appLayoutServer(manifest: ProductPlateManifest) {
	const { teams } = featuresForProfile(manifest.profile);
	return `import { createConvexHttpClient } from '@mmailaender/convex-better-auth-svelte/sveltekit';
import { redirect } from '@sveltejs/kit';
import { api } from '#convex/_generated/api.js';
import { resolve } from '$app/paths';
import type { LayoutServerLoad } from './$types';

const baseOrigin = 'https://product-plate.invalid';

function hasControlChar(value: string) {
	for (let i = 0; i < value.length; i += 1) {
		const code = value.charCodeAt(i);
		if (code <= 0x1f || code === 0x7f) return true;
	}
	return false;
}

function safeNextPath(next: string | null | undefined, fallback: string) {
	if (!next || next !== next.trim() || !next.startsWith('/') || next.includes('\\\\') || hasControlChar(next)) {
		return fallback;
	}
	try {
		const parsed = new URL(next, baseOrigin);
		const normalized = parsed.pathname.replace(/\\/$/, '') || '/';
		if (parsed.origin !== baseOrigin || normalized === '/auth' || normalized.startsWith('/auth/')) return fallback;
		return \`\${parsed.pathname}\${parsed.search}\${parsed.hash}\`;
	} catch {
		return fallback;
	}
}

export const load: LayoutServerLoad = async ({ locals, url }) => {
	const signInPath = resolve('/auth/sign-in');
	const target = safeNextPath(\`\${url.pathname}\${url.search}\`, '');
	const nextQuery = target && !['/dashboard', '/onboarding', '/'].includes(url.pathname.replace(/\\/$/, '') || '/') ? \`?next=\${encodeURIComponent(target)}\` : '';
	if (!locals.token) redirect(303, \`\${signInPath}\${nextQuery}\`);
	const client = createConvexHttpClient({ token: locals.token });
	const currentUser = await client.query(api.auth.getCurrentUser, {});
	if (!currentUser) redirect(303, \`\${signInPath}\${nextQuery}\`);
	const [profile, currentWorkspace${teams ? ', workspaces' : ''}] = await Promise.all([
		client.query(api.userProfiles.getCurrent, {}),
		client.query(api.organizations.getCurrent, {})${teams ? ',\n\t\tclient.query(api.organizations.listCurrent, {})' : ''}
	]);
	const onboardingPath = resolve('onboarding');
	const onboardingUrl = new URL(onboardingPath, url);
	const isOnboarding = url.pathname.replace(/\\/$/, '') === onboardingUrl.pathname.replace(/\\/$/, '');
	if (!profile && !isOnboarding) redirect(303, \`\${onboardingPath}\${nextQuery}\`);
	if (profile && isOnboarding) redirect(303, safeNextPath(url.searchParams.get('next'), resolve('dashboard')));
	return { currentUser, profile, currentWorkspace${teams ? ', workspaces' : ''} };
};
`;
}

function appLayout(manifest: ProductPlateManifest) {
	const { teams } = featuresForProfile(manifest.profile);
	return `<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import { api } from '#convex/_generated/api.js';
	import { useQuery } from 'convex-svelte';
	import AppSidebar from '#lib/components/app-sidebar.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
	const currentUserQuery = useQuery(api.auth.getCurrentUser, {});
	const profileQuery = useQuery(api.userProfiles.getCurrent, {});
${teams ? '\tconst currentWorkspaceQuery = useQuery(api.organizations.getCurrent, {});\n\tconst workspacesQuery = useQuery(api.organizations.listCurrent, {});\n' : ''}	let isLiveReady = $derived(Boolean(currentUserQuery.data));
	let currentUser = $derived(currentUserQuery.data ?? data.currentUser);
	let profile = $derived(isLiveReady && profileQuery.data !== undefined ? profileQuery.data : data.profile);
${teams ? '\tlet currentWorkspace = $derived(isLiveReady && currentWorkspaceQuery.data !== undefined ? currentWorkspaceQuery.data : data.currentWorkspace);\n\tlet workspaces = $derived(isLiveReady && workspacesQuery.data !== undefined ? workspacesQuery.data : data.workspaces);\n' : ''}	let showSidebar = $derived(page.url.pathname !== resolve('onboarding') && Boolean(profile));
</script>
<svelte:head><meta name="robots" content="noindex,nofollow" /></svelte:head>
<Sidebar.Provider>
	{#if showSidebar}<AppSidebar {currentUser}${teams ? ' {currentWorkspace} {workspaces}' : ''} />{/if}
	<Sidebar.Inset class={['min-w-0', !showSidebar && 'w-full']}>{@render children()}</Sidebar.Inset>
</Sidebar.Provider>
`;
}

function appSidebar(manifest: ProductPlateManifest) {
	const { teams: team, ai } = featuresForProfile(manifest.profile);
	const icons = [
		'LayoutDashboard',
		'CreditCard',
		'Settings',
		'Users',
		'MessageSquareWarning',
		...(team ? ['Building2'] : []),
		...(ai ? ['MessageSquareText'] : [])
	].join(', ');
	return `<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { ${icons} } from '@lucide/svelte';
	import NavMain from './nav-main.svelte';
	import NavUser from './nav-user.svelte';
${team ? "\timport TeamSwitcher from './team-switcher.svelte';\n\timport type { Doc } from '#convex/_generated/dataModel.js';\n" : ''}	import AppLogo from './app-logo.svelte';
	import { APP_NAME } from '#lib/constants.ts';
	import { getBrowserTelemetry } from '#lib/telemetry-browser.ts';

	interface SidebarUser {
		_id: string;
		name: string;
		email: string;
		image?: string | null;
		role?: string | null;
	}
${team ? "\n\tinterface WorkspaceOptionSource {\n\t\torganization: Doc<'organizations'>;\n\t}\n" : ''}
	let { currentUser${team ? ', currentWorkspace = null, workspaces = []' : ''} }: { currentUser: SidebarUser${team ? '; currentWorkspace?: WorkspaceOptionSource | null; workspaces?: readonly WorkspaceOptionSource[]' : ''} } = $props();
	let identifiedUserId: string | undefined;
	$effect(() => { if (currentUser._id && currentUser._id !== identifiedUserId) { identifiedUserId = currentUser._id; getBrowserTelemetry().identify(currentUser._id); } });
	let isAdmin = $derived(currentUser.role === 'admin');
${team ? '\tlet workspaceOptions = $derived(workspaces.map((workspace) => ({ id: workspace.organization._id, name: workspace.organization.name, plan: workspace.organization.planKey })));\n' : ''}	const navMain = [
		{ title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
		{ title: 'Billing', url: '/billing', icon: CreditCard },
${team ? "\t\t{ title: 'Workspace', url: '/workspace', icon: Building2 },\n" : ''}${ai ? "\t\t{ title: 'Assistant', url: '/assistant', icon: MessageSquareText },\n" : ''}
	];
	const navAdmin = [
		{ title: 'Users', url: '/admin/users', icon: Users },
		{ title: 'Feedback', url: '/admin/feedback', icon: MessageSquareWarning }
	];
	const navSettings = [{ title: 'Settings', url: '/settings', icon: Settings }];
</script>
<Sidebar.Root collapsible="icon">
	<Sidebar.Header>
${team ? '\t\t{#if workspaceOptions.length > 0}\n\t\t\t<TeamSwitcher teams={workspaceOptions} activeId={currentWorkspace?.organization._id} />\n\t\t{:else}\n' : ''}\t\t\t<Sidebar.Menu><Sidebar.MenuItem><Sidebar.MenuButton>{#snippet child({ props })}<a href={resolve('/')} {...props}><AppLogo class="size-5" /><span>{APP_NAME}</span></a>{/snippet}</Sidebar.MenuButton></Sidebar.MenuItem></Sidebar.Menu>
${team ? '\t\t{/if}\n' : ''}\t</Sidebar.Header>
	<Sidebar.Content>
		<NavMain items={navMain} />
		{#if isAdmin}<NavMain label="Admin" items={navAdmin} class="group-data-[collapsible=icon]:hidden" />{/if}
		<NavMain items={navSettings} class="mt-auto" />
	</Sidebar.Content>
	<Sidebar.Footer><NavUser user={{ name: currentUser.name || 'User', email: currentUser.email, avatar: currentUser.image ?? '' }} /></Sidebar.Footer>
</Sidebar.Root>
`;
}

function prelaunchHooks() {
	return `import { GIT_SHA, OBSERVABILITY_LOG_REQUESTS } from '$app/env/private';
import { PUBLIC_SENTRY_DSN } from '$app/env/public';
import { handleErrorWithSentry, initCloudflareSentryHandle, sentryHandle, setTag } from '@sentry/sveltekit';
import { sequence, type Handle, type HandleServerError } from '@sveltejs/kit/hooks';
import { scrubSentryEvent, sentryDataCollection } from '#lib/sentry.ts';

const cloudflareSentryHandle = initCloudflareSentryHandle({ dsn: PUBLIC_SENTRY_DSN, enabled: Boolean(PUBLIC_SENTRY_DSN), release: GIT_SHA, dataCollection: sentryDataCollection, beforeSend: (event) => scrubSentryEvent(event, { gitSha: GIT_SHA }) });

const appHandle: Handle = async ({ event, resolve }) => {
	const startedAt = Date.now();
	const requestId = event.request.headers.get('x-request-id') ?? crypto.randomUUID();
	event.locals.requestId = requestId;
	setTag('request_id', requestId);
	if (GIT_SHA) setTag('git_sha', GIT_SHA);
	const resolved = await resolve(event);
	const response = new Response(resolved.body, resolved);
	response.headers.set('x-request-id', requestId);
	response.headers.set('x-content-type-options', 'nosniff');
	response.headers.set('x-frame-options', 'DENY');
	response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
	if (event.url.protocol === 'https:') response.headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains');
	if (OBSERVABILITY_LOG_REQUESTS) console.info('request.completed', { requestId, method: event.request.method, pathname: event.url.pathname, status: response.status, durationMs: Date.now() - startedAt });
	return response;
};

export const handle = sequence(cloudflareSentryHandle, sentryHandle(), appHandle);
const appHandleError: HandleServerError = ({ kind, event }) => ({
	...(kind === 'unknown' && { message: 'The request could not be completed.' }),
	requestId: event.locals.requestId
});
export const handleError = handleErrorWithSentry(appHandleError);
`;
}

function publicPageShell() {
	return `<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import { APP_NAME } from '#lib/constants.ts';
	interface Props { children: Snippet; title?: string; eyebrow?: string; description?: string; }
	let { children, title, eyebrow, description }: Props = $props();
</script>
<nav class="mx-auto flex max-w-5xl items-center justify-between px-6 py-6"><a href={resolve('/')} class="font-semibold">{APP_NAME}</a><div class="flex gap-4 text-sm"><a href={resolve('/blog')}>Blog</a><a href={resolve('/legal/privacy')}>Privacy</a></div></nav>
<div id="main-content" class="mx-auto max-w-5xl px-6 py-16">
	{#if title}<header class="mb-10">{#if eyebrow}<p class="text-sm text-primary">{eyebrow}</p>{/if}<h1 class="mt-2 text-4xl font-semibold">{title}</h1>{#if description}<p class="mt-4 max-w-2xl text-muted-foreground">{description}</p>{/if}</header>{/if}
	{@render children()}
</div>
`;
}

function errorPage() {
	return `<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { APP_NAME } from '#lib/constants.ts';
	let copied = $state(false);
	let requestId = $derived(page.error?.requestId);
	async function copy() { if (requestId) { await navigator.clipboard.writeText(requestId); copied = true; } }
</script>
<svelte:head><title>{page.status} | {APP_NAME}</title><meta name="robots" content="noindex" /></svelte:head>
<main class="grid min-h-screen place-items-center px-6"><div class="max-w-lg text-center"><p class="text-sm text-primary">Error {page.status}</p><h1 class="mt-3 text-3xl font-semibold">{page.status === 404 ? 'Page not found' : 'We could not load this page'}</h1><p class="mt-4 text-muted-foreground">{page.error?.message}</p>{#if requestId}<button class="mt-4 rounded-md border px-3 py-2 font-mono text-xs" onclick={copy}>{copied ? 'Request ID copied' : 'Copy request ID: ' + requestId}</button>{/if}<p class="mt-8 flex justify-center gap-4"><a href={resolve('/')} class="underline">Return home</a>{#if page.data.supportEmail}<a href={'mailto:' + page.data.supportEmail + '?subject=Support request ' + (requestId ?? '')} class="underline">Contact support</a>{/if}</p></div></main>
`;
}

function prelaunchSchema() {
	return `import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
export default defineSchema({
	waitlistSubscribers: defineTable({
		email: v.string(), emailNormalized: v.string(), status: v.union(v.literal('subscribed'), v.literal('unsubscribed')),
		source: v.optional(v.string()), utmSource: v.optional(v.string()), utmMedium: v.optional(v.string()), utmCampaign: v.optional(v.string()),
		createdAt: v.number(), updatedAt: v.number(), unsubscribedAt: v.optional(v.number())
	}).index('by_emailNormalized', ['emailNormalized']).index('by_status_and_createdAt', ['status', 'createdAt']),
	waitlistRateLimits: defineTable({ fingerprint: v.string(), windowStart: v.number(), count: v.number(), updatedAt: v.number() })
		.index('by_fingerprint_and_windowStart', ['fingerprint', 'windowStart']).index('by_updatedAt', ['updatedAt'])
});
`;
}

function environmentExample(manifest: ProductPlateManifest, production: boolean) {
	const transactionalEmailFrom = `${manifest.product.name} <no-reply@example.com>`;
	const lines = [
		`CONVEX_DEPLOYMENT=${production ? 'prod' : 'dev'}:your-project`,
		'PUBLIC_CONVEX_URL=https://your-project.convex.cloud',
		`SITE_URL=${production ? (manifest.product.productionUrl ?? `https://${manifest.product.slug}.example.com`) : 'http://localhost:5173'}`,
		'SUPPORT_EMAIL=',
		'PUBLIC_POSTHOG_KEY=',
		'PUBLIC_POSTHOG_HOST=https://us.i.posthog.com',
		'PUBLIC_SENTRY_DSN=',
		'RESEND_API_KEY=',
		`TRANSACTIONAL_EMAIL_FROM="${transactionalEmailFrom.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`
	];
	if (manifest.profile === 'prelaunch') {
		lines.push('WAITLIST_FINGERPRINT_SECRET=', 'WAITLIST_EXPORT_SECRET=');
	} else {
		lines.push(
			`BETTER_AUTH_URL=${production ? (manifest.product.productionUrl ?? `https://${manifest.product.slug}.example.com`) : 'http://localhost:5173'}`,
			'BETTER_AUTH_SECRET=',
			`AUTH_REQUIRE_EMAIL_VERIFICATION=${production ? 'true' : 'false'}`,
			'AUTH_MAGIC_LINK_ENABLED=false',
			'GOOGLE_CLIENT_ID=',
			'GOOGLE_CLIENT_SECRET=',
			'AUTUMN_SECRET_KEY='
		);
	}
	if (featuresForProfile(manifest.profile).ai)
		lines.push('OPENROUTER_API_KEY=', 'CHAT_MODEL=openrouter/free');
	return `${lines.join('\n')}\n`;
}

function generatedAppCss(theme: ProductPlateManifest['theme']) {
	const palette =
		theme === 'claude'
			? {
					background: '0.965 0.012 80',
					foreground: '0.23 0.015 55',
					primary: '0.55 0.16 45',
					radius: '0.5rem'
				}
			: theme === 'zen'
				? {
						background: '0.97 0.008 105',
						foreground: '0.24 0.018 95',
						primary: '0.42 0.08 145',
						radius: '0.375rem'
					}
				: theme === 'neutral'
					? { background: '1 0 0', foreground: '0.18 0 0', primary: '0.22 0 0', radius: '0.5rem' }
					: {
							background: '0.985 0.002 95',
							foreground: '0.205 0.01 65',
							primary: '0.58 0.19 45',
							radius: '0.625rem'
						};
	return `@import 'tailwindcss';
@custom-variant dark (&:is(.dark *));
@theme inline {
	--color-background: var(--background); --color-foreground: var(--foreground);
	--color-card: var(--card); --color-card-foreground: var(--card-foreground);
	--color-popover: var(--popover); --color-popover-foreground: var(--popover-foreground);
	--color-primary: var(--primary); --color-primary-foreground: var(--primary-foreground);
	--color-secondary: var(--secondary); --color-secondary-foreground: var(--secondary-foreground);
	--color-muted: var(--muted); --color-muted-foreground: var(--muted-foreground);
	--color-accent: var(--accent); --color-accent-foreground: var(--accent-foreground);
	--color-destructive: var(--destructive); --color-border: var(--border); --color-input: var(--input); --color-ring: var(--ring);
	--radius-sm: calc(var(--radius) - 4px); --radius-md: calc(var(--radius) - 2px); --radius-lg: var(--radius); --radius-xl: calc(var(--radius) + 4px);
}
:root {
	--background: oklch(${palette.background}); --foreground: oklch(${palette.foreground});
	--card: oklch(${palette.background}); --card-foreground: oklch(${palette.foreground});
	--popover: oklch(${palette.background}); --popover-foreground: oklch(${palette.foreground});
	--primary: oklch(${palette.primary}); --primary-foreground: oklch(0.985 0 0);
	--secondary: oklch(0.94 0.006 90); --secondary-foreground: oklch(${palette.foreground});
	--muted: oklch(0.95 0.005 90); --muted-foreground: oklch(0.5 0.012 70);
	--accent: oklch(0.93 0.01 85); --accent-foreground: oklch(${palette.foreground});
	--destructive: oklch(0.58 0.22 27); --border: oklch(0.88 0.008 85); --input: oklch(0.88 0.008 85); --ring: oklch(${palette.primary}); --radius: ${palette.radius};
}
.dark { --background: oklch(0.18 0.008 75); --foreground: oklch(0.96 0.004 90); --card: oklch(0.22 0.008 75); --card-foreground: var(--foreground); --popover: var(--card); --popover-foreground: var(--foreground); --primary-foreground: oklch(0.12 0 0); --secondary: oklch(0.28 0.01 75); --secondary-foreground: var(--foreground); --muted: oklch(0.27 0.008 75); --muted-foreground: oklch(0.72 0.01 80); --accent: oklch(0.3 0.012 75); --accent-foreground: var(--foreground); --border: oklch(1 0 0 / 14%); --input: oklch(1 0 0 / 18%); }
@media (pointer: coarse), (max-width: 639px) { [data-slot='button'], [data-slot='input'] { min-width: 2.75rem; min-height: 2.75rem; } [data-slot='input'] { font-size: 1rem; } }
@layer base { * { @apply border-border outline-ring/50; } body { @apply bg-background text-foreground; font-family: Inter, ui-sans-serif, system-ui, sans-serif; } }
`;
}

function generatedQualityWorkflow(manifest: ProductPlateManifest) {
	const authEnvironment =
		manifest.providers.auth === 'better-auth'
			? `  BETTER_AUTH_URL: https://ci.example.com
  BETTER_AUTH_SECRET: ci-only-secret-that-is-never-deployed
`
			: '';
	return `name: Quality
on: [push, pull_request]
env:
  PUBLIC_CONVEX_URL: https://agreeable-otter-123.convex.cloud
  PUBLIC_CONVEX_SITE_URL: https://agreeable-otter-123.convex.site
  SITE_URL: https://ci.example.com
${authEnvironment}jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.3.13 }
      - run: bun install --frozen-lockfile
      - name: Install browser
        run: |
          for attempt in 1 2 3; do
            bunx playwright install --with-deps chromium && exit 0
            echo "Browser install attempt $attempt failed, retrying." >&2
            sleep $((attempt * 20))
          done
          exit 1
      - run: bun run lint
      - run: bun run check
      - run: bun run test:unit
      - run: bun run audit
      - run: bun run build
      - run: bun run test:e2e
        env: { PLAYWRIGHT_PREBUILT: 'true' }
`;
}

/** Secrets the Worker reads at runtime. Set by the production deploy and kept across versions. */
function workerSecretNames(manifest: ProductPlateManifest) {
	return [
		'RESEND_API_KEY',
		...(manifest.profile === 'prelaunch'
			? ['WAITLIST_FINGERPRINT_SECRET', 'WAITLIST_EXPORT_SECRET']
			: []),
		...(featuresForProfile(manifest.profile).ai ? ['OPENROUTER_API_KEY'] : [])
	];
}

const workerVariableNames = [
	'SITE_URL',
	'TRANSACTIONAL_EMAIL_FROM',
	'SUPPORT_EMAIL',
	'PUBLIC_POSTHOG_KEY',
	'PUBLIC_POSTHOG_HOST',
	'PUBLIC_SENTRY_DSN'
];

function convexRuntimeEnvironment(manifest: ProductPlateManifest) {
	return manifest.profile === 'prelaunch'
		? ['WAITLIST_EXPORT_SECRET']
		: [
				'SITE_URL',
				'BETTER_AUTH_URL',
				'BETTER_AUTH_SECRET',
				'AUTH_REQUIRE_EMAIL_VERIFICATION',
				'AUTH_MAGIC_LINK_ENABLED',
				'AUTUMN_SECRET_KEY',
				'RESEND_API_KEY',
				'TRANSACTIONAL_EMAIL_FROM',
				'PRODUCT_NAME'
			];
}

function convexReadinessQuery(manifest: ProductPlateManifest) {
	return `import { query } from './_generated/server';
import { v } from 'convex/values';

const requiredEnvironment = ${JSON.stringify(convexRuntimeEnvironment(manifest))} as const;

export const check = query({
	args: {},
	returns: v.object({ ready: v.boolean() }),
	handler: async () => ({
		ready: requiredEnvironment.every((name) => Boolean(process.env[name]?.trim()))
	})
});
`;
}

function runtimeHealthRoute(manifest: ProductPlateManifest) {
	const requiredEnvironment = workerSecretNames(manifest);
	const runtimeEnvironment = requiredEnvironment
		.map((name) => `\t${JSON.stringify(name)}: ${name}`)
		.join(',\n');
	return `import { ${requiredEnvironment.join(', ')} } from '$app/env/private';
import { PUBLIC_CONVEX_URL } from '$app/env/public';
import { ConvexHttpClient } from 'convex/browser';
import { makeFunctionReference } from 'convex/server';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const profile = ${JSON.stringify(manifest.profile)};
const requiredEnvironment = ${JSON.stringify(requiredEnvironment)} as const;
const runtimeEnvironment = {
${runtimeEnvironment}
} satisfies Record<(typeof requiredEnvironment)[number], string | undefined>;
const readinessQuery = makeFunctionReference<'query', Record<string, never>, { ready: boolean }>('readiness:check');

export const GET: RequestHandler = async () => {
	const missing = requiredEnvironment.filter((name) => !runtimeEnvironment[name]?.trim());
	if (missing.length > 0) {
		console.error('readiness.runtime_missing', { missing });
		return json({ ready: false, profile }, { status: 503 });
	}
	try {
		const client = new ConvexHttpClient(PUBLIC_CONVEX_URL);
		const backend = await client.query(readinessQuery, {});
		if (!backend.ready) return json({ ready: false, profile }, { status: 503 });
		return json({ ready: true, profile }, { headers: { 'cache-control': 'no-store' } });
	} catch (error) {
		console.error('readiness.convex_failed', { error: error instanceof Error ? error.message : 'unknown' });
		return json({ ready: false, profile }, { status: 503 });
	}
};
`;
}

function generatedDeployWorkflow(manifest: ProductPlateManifest) {
	const authenticated = manifest.providers.auth === 'better-auth';
	const convexNames = convexRuntimeEnvironment(manifest);
	const secretEnvironment = [
		...new Set([
			...workerSecretNames(manifest),
			...convexNames.filter((name) => name.endsWith('_SECRET') || name.endsWith('_KEY'))
		])
	];
	const variableLines = workerVariableNames
		.filter((name) => name !== 'SITE_URL')
		.map((name) => `          ${name}: \${{ vars.${name} }}`)
		.join('\n');
	const secretLines = secretEnvironment
		.map((name) => `          ${name}: \${{ secrets.${name} }}`)
		.join('\n');
	const convexAuthEnvironment = authenticated
		? `
          AUTH_REQUIRE_EMAIL_VERIFICATION: \${{ github.event_name == 'pull_request' && 'false' || 'true' }}
          AUTH_MAGIC_LINK_ENABLED: 'false'`
		: '';
	return `name: Deploy
on:
  push: { branches: [main] }
  pull_request: { branches: [main] }
permissions:
  contents: read
concurrency:
  group: deploy-\${{ github.event.pull_request.number || github.ref }}
  cancel-in-progress: \${{ github.event_name == 'pull_request' }}
jobs:
  deploy:
    name: Convex and Cloudflare Workers
    runs-on: ubuntu-latest
    environment: \${{ github.event_name == 'pull_request' && 'preview' || 'production' }}
    env:
      IS_PREVIEW: \${{ github.event_name == 'pull_request' }}
      CONVEX_DEPLOY_KEY: \${{ secrets.CONVEX_DEPLOY_KEY }}
      CLOUDFLARE_API_TOKEN: \${{ secrets.CLOUDFLARE_API_TOKEN }}
      CLOUDFLARE_ACCOUNT_ID: \${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
      GIT_SHA: \${{ github.sha }}
    steps:
      - uses: actions/checkout@v7
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.3.13 }
      - uses: actions/setup-node@v7
        with: { node-version: '22' }
      - run: bun install --frozen-lockfile
      - name: Check deploy credentials
        run: |
          test -n "$CONVEX_DEPLOY_KEY"
          test -n "$CLOUDFLARE_API_TOKEN"
          test -n "$CLOUDFLARE_ACCOUNT_ID"
      - name: Strict production preflight
        if: github.event_name != 'pull_request'
        env:
          SITE_URL: \${{ vars.SITE_URL }}
        run: bun run doctor -- --strict
      # Convex runs the build with PUBLIC_CONVEX_URL set to the target deployment,
      # then pushes backend functions only after the build succeeds.
      - name: Build, then deploy Convex
        env:
          HEAD_REF: \${{ github.head_ref }}
        run: |
          if [ "$IS_PREVIEW" = "true" ]; then
            bun convex deploy --cmd "bun run build" --cmd-url-env-var-name PUBLIC_CONVEX_URL \\
              --preview-name "$HEAD_REF" --message "$GIT_SHA"
          else
            bun convex deploy --cmd "bun run build" --cmd-url-env-var-name PUBLIC_CONVEX_URL \\
              --message "$GIT_SHA"
          fi
      - name: Deploy Worker
        id: worker
        env:
          SITE_URL: \${{ vars.SITE_URL }}
          PR_NUMBER: \${{ github.event.pull_request.number }}
${secretLines}
${variableLines}
        run: |
          export WRANGLER_OUTPUT_FILE_PATH="$RUNNER_TEMP/wrangler-output.ndjson"
          if [ "$IS_PREVIEW" = "true" ]; then
            bunx wrangler versions upload --preview-alias "pr-$PR_NUMBER" \\
              --message "$GIT_SHA"
            url=$(jq -r 'select(.type == "version-upload") | .preview_alias_url // .preview_url' "$WRANGLER_OUTPUT_FILE_PATH")
          else
            test -n "$SITE_URL"
            secrets="$RUNNER_TEMP/worker-secrets.json"
            jq -n '${JSON.stringify(workerSecretNames(manifest))} | map({ key: ., value: env[.] }) | map(select(.value != null and .value != "")) | from_entries' > "$secrets"
            vars=()
            for name in ${workerVariableNames.join(' ')}; do
              if [ -n "\${!name}" ]; then vars+=(--var "$name:\${!name}"); fi
            done
            bunx wrangler deploy "\${vars[@]}" --secrets-file "$secrets" --message "$GIT_SHA"
            rm -f "$secrets"
            url="$SITE_URL"
          fi
          test -n "$url" && test "$url" != "null"
          echo "url=$url" >> "$GITHUB_OUTPUT"
      - name: Set Convex runtime values
        env:
          SITE_URL: \${{ steps.worker.outputs.url }}
          BETTER_AUTH_URL: \${{ steps.worker.outputs.url }}${convexAuthEnvironment}
${secretLines}
${variableLines}
        run: |
          PRODUCT_NAME=$(jq -r .product.name product-plate.json)
          export PRODUCT_NAME
          for name in ${convexNames.join(' ')}; do
            test -n "\${!name}" || { echo "$name is required." >&2; exit 1; }
            printf '%s' "\${!name}" | bun convex env set "$name"
          done
      - name: Smoke deployed profile
        env:
          DEPLOYED_URL: \${{ steps.worker.outputs.url }}
        run: bun scripts/smoke-deploy.ts
      - name: Deployment summary
        if: always()
        run: |
          {
            echo "## Deployment"
            echo "- Frontend: \${{ steps.worker.outputs.url || 'not deployed' }}"
            echo "- Convex: \${{ github.event_name == 'pull_request' && 'isolated preview' || 'production' }}"
            echo "- Git SHA: $GIT_SHA"
            echo "- Rollback: \`bunx wrangler rollback\`, and keep Convex schema changes backward compatible (widen, migrate, narrow)."
          } >> "$GITHUB_STEP_SUMMARY"
`;
}

function smokeDeployScript(manifest: ProductPlateManifest) {
	const routeSmoke =
		manifest.profile === 'prelaunch'
			? `
	const waitlist = await fetcher(new URL('/api/waitlist', baseUrl), {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ email: 'invalid' }),
		signal: AbortSignal.timeout(15_000)
	});
	if (waitlist.status !== 400) throw new Error(\`Waitlist route returned \${waitlist.status}.\`);`
			: `
	const session = await fetcher(new URL('/api/auth/get-session', baseUrl), {
		headers: { accept: 'application/json' },
		signal: AbortSignal.timeout(15_000)
	});
	if (session.status !== 200) throw new Error(\`Auth session route returned \${session.status}.\`);${
		featuresForProfile(manifest.profile).ai
			? `
	const chat = await fetcher(new URL('/api/chat', baseUrl), {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ messages: [] }),
		signal: AbortSignal.timeout(15_000)
	});
	if (chat.status !== 401) throw new Error(\`Unauthenticated chat route returned \${chat.status}.\`);`
			: ''
	}`;
	return `#!/usr/bin/env bun
interface SmokeOptions {
	fetcher?: typeof fetch;
	wait?: (delayMs: number) => Promise<void>;
	attempts?: number;
	delayMs?: number;
}

const defaultWait = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

async function smokeAttempt(baseUrl: string, fetcher: typeof fetch) {
	const page = await fetcher(baseUrl, { redirect: 'follow', signal: AbortSignal.timeout(15_000) });
	if (!page.ok) throw new Error(\`Deployment page returned \${page.status}.\`);
	if (!(await page.text()).toLowerCase().includes('<main')) throw new Error('Deployment did not render the primary page.');

	const health = await fetcher(new URL('/api/health', baseUrl), {
		headers: { accept: 'application/json' },
		signal: AbortSignal.timeout(15_000)
	});
	if (!health.ok) throw new Error(\`Runtime readiness returned \${health.status}.\`);
	// SAFETY: the health endpoint answers with the readiness contract or fails the check.
	const readiness = await health.json() as { ready?: boolean; profile?: string };
	if (!readiness.ready || readiness.profile !== ${JSON.stringify(manifest.profile)}) {
		throw new Error('Runtime readiness response did not match the generated profile.');
	}
${routeSmoke}
}

export async function smokeDeployment(url: string, options: SmokeOptions = {}) {
	const fetcher = options.fetcher ?? fetch;
	const wait = options.wait ?? defaultWait;
	const attempts = options.attempts ?? 12;
	const delayMs = options.delayMs ?? 5_000;
	let lastError: Error | undefined;
	for (let attempt = 1; attempt <= attempts; attempt += 1) {
		try {
			await smokeAttempt(url, fetcher);
			return;
		} catch (error) {
			lastError = error instanceof Error ? error : new Error('Deployment smoke failed.');
			if (attempt < attempts) {
				console.warn(\`Smoke attempt \${attempt}/\${attempts} failed: \${lastError.message}\`);
				await wait(delayMs);
			}
		}
	}
	throw lastError ?? new Error('Deployment smoke failed.');
}

if (import.meta.main) {
	const url = process.env.DEPLOYED_URL;
	if (!url) throw new Error('DEPLOYED_URL is required.');
	await smokeDeployment(url);
	console.log(\`Smoke passed: \${url}\`);
}
`;
}

function profileE2e(manifest: ProductPlateManifest) {
	if (manifest.profile === 'prelaunch') {
		return `import { expect, test } from '@playwright/test';
test('landing and waitlist', async ({ page }) => {
	await page.route('**/api/waitlist', (route) => route.fulfill({ status: 202, contentType: 'application/json', body: '{"accepted":true}' }));
	await page.goto('/');
	await expect(page.getByRole('heading', { name: ${JSON.stringify(manifest.product.name)} })).toBeVisible();
	await page.getByLabel('Email address').fill('founder@example.com');
	await page.getByRole('button', { name: 'Join waitlist' }).click();
	await expect(page.getByText('You are on the list.')).toBeVisible();
});
test('touch-sized waitlist controls', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const emailBox = await page.getByLabel('Email address').boundingBox();
	const submitBox = await page.getByRole('button', { name: 'Join waitlist' }).boundingBox();
	expect(emailBox?.height).toBeGreaterThanOrEqual(44);
	expect(submitBox?.height).toBeGreaterThanOrEqual(44);
	expect(Math.abs((emailBox?.width ?? 0) - (submitBox?.width ?? 0))).toBeLessThanOrEqual(1);
});
`;
	}
	const aiProviderTest = featuresForProfile(manifest.profile).ai
		? `
test('unauthenticated AI request fails safely', async ({ request }) => {
	const response = await request.post('/api/chat', { data: { messages: [{ id: 'message-1', role: 'user', parts: [{ type: 'text', text: 'Hello' }] }] } });
	expect(response.status()).toBe(401);
	expect(await response.text()).not.toContain('OPENROUTER_API_KEY');
});
`
		: '';
	return `import { expect, test } from '@playwright/test';
test('landing exposes the real signup path', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: ${JSON.stringify(manifest.product.name)} })).toBeVisible();
	await expect(page.getByRole('link', { name: 'Create account' })).toHaveAttribute('href', '/auth/sign-up');
	await page.getByRole('link', { name: 'Create account' }).click();
	await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();
});
test('password recovery surfaces are available', async ({ page }) => {
	await page.goto('/auth/forgot-password');
	await expect(page.getByRole('heading', { name: 'Forgot password' })).toBeVisible();
	await page.goto('/auth/reset-password?token=browser-smoke');
	await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible();
});
test('touch-sized authentication controls', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/auth/sign-up');
	for (const label of ['Name', 'Email', 'Password']) {
		expect((await page.getByLabel(label, { exact: true }).boundingBox())?.height).toBeGreaterThanOrEqual(44);
	}
});
${aiProviderTest}
	`;
}

/** The template's own analytics script host must not ship in generated apps. */
async function removeTemplateAnalyticsHost(destination: string) {
	const vitePath = join(destination, 'vite.config.ts');
	const content = await readFile(vitePath, 'utf8');
	const next = content.replace(", 'https://cool.rgo.pt'", '');
	if (next === content)
		throw new Error('vite.config.ts no longer lists the template analytics host.');
	await writeFile(vitePath, next);
}

async function stripRepositoryOnlyDevenvCommands(destination: string, productName: string) {
	const devenvPath = join(destination, 'devenv.nix');
	if (!(await exists(devenvPath))) return;
	const content = await readFile(devenvPath, 'utf8');
	const encodedBanner = Array.from(
		new TextEncoder().encode(productName),
		(byte) => `\\${byte.toString(8).padStart(3, '0')}`
	).join('');
	const next = content
		.split('\n')
		.filter((line) => {
			const trimmed = line.trim();
			return !(
				trimmed.startsWith('verify-full.exec =') ||
				trimmed.startsWith('verify-profiles.exec =') ||
				trimmed.startsWith('echo "  verify-full ') ||
				trimmed.startsWith('echo "  verify-profiles ')
			);
		})
		.join('\n')
		.replace('    echo "  Product Plate"', `    printf '  ${encodedBanner}\\n'`);
	if (next !== content) await writeFile(devenvPath, next);
}

async function rewriteGeneratedLintGuidance(destination: string) {
	const oxlintPath = join(destination, 'oxlint.config.ts');
	if (!(await exists(oxlintPath))) return;
	const content = await readFile(oxlintPath, 'utf8');
	const next = content.replace(
		'Prefer Svelte 5 runes for local state. See docs/svelte/advanced_state_management.md when a shared store is still appropriate.',
		'Prefer Svelte 5 runes for local state. Use a Svelte store only for state shared outside a component tree.'
	);
	if (next !== content) await writeFile(oxlintPath, next);
}

async function protectAiProviderConfiguration(destination: string) {
	const chatPath = join(destination, 'src/routes/api/chat/+server.ts');
	if (!(await exists(chatPath))) return;
	const content = await readFile(chatPath, 'utf8');
	const providerCheck = `\tif (!OPENROUTER_API_KEY) {
\t\treturn new Response('OPENROUTER_API_KEY is not configured.', { status: 503 });
\t}
\tif (!locals.token) return new Response('Unauthorized.', { status: 401 });`;
	const protectedCheck = `\tif (!locals.token) return new Response('Unauthorized.', { status: 401 });
\tif (!OPENROUTER_API_KEY) {
\t\treturn new Response('OPENROUTER_API_KEY is not configured.', { status: 503 });
\t}`;
	const next = content.replace(providerCheck, protectedCheck);
	if (next !== content) await writeFile(chatPath, next);
}

export async function applyProfileTransforms(destination: string, manifest: ProductPlateManifest) {
	const authenticated = manifest.providers.auth === 'better-auth';
	await write(destination, 'src/lib/constants.ts', constants(manifest));
	await write(destination, 'src/routes/+layout.server.ts', rootLayoutServer(authenticated));
	await write(destination, 'src/routes/+layout.svelte', rootLayout(authenticated));
	await write(destination, 'src/routes/+page.svelte', landingPage(manifest));
	await write(destination, 'src/routes/+error.svelte', errorPage());
	await write(destination, 'src/lib/components/public-page-shell.svelte', publicPageShell());
	await write(destination, '.env.example', environmentExample(manifest, false));
	await write(destination, '.env.server.example', environmentExample(manifest, true));
	await write(
		destination,
		'wrangler.jsonc',
		`${JSON.stringify({ name: manifest.product.slug, compatibility_date: '2026-11-20', compatibility_flags: ['nodejs_compat'], keep_vars: true, preview_urls: true, observability: { enabled: true }, vars: { SITE_URL: manifest.product.productionUrl ?? `https://${manifest.product.slug}.example.com` } }, null, '\t')}\n`
	);
	await writeFile(join(destination, 'src/app.css'), generatedAppCss(manifest.theme));
	await write(destination, '.github/workflows/quality.yml', generatedQualityWorkflow(manifest));
	await write(destination, '.github/workflows/deploy.yml', generatedDeployWorkflow(manifest));
	await write(destination, 'scripts/smoke-deploy.ts', smokeDeployScript(manifest));
	await write(destination, 'src/convex/readiness.ts', convexReadinessQuery(manifest));
	await write(destination, 'src/routes/api/health/+server.ts', runtimeHealthRoute(manifest));
	await write(destination, 'e2e/profile.test.ts', profileE2e(manifest));
	await removeTemplateAnalyticsHost(destination);
	await stripRepositoryOnlyDevenvCommands(destination, manifest.product.name);
	await rewriteGeneratedLintGuidance(destination);
	if (featuresForProfile(manifest.profile).ai) await protectAiProviderConfiguration(destination);

	if (authenticated) {
		await write(destination, 'src/routes/(app)/+layout.server.ts', appLayoutServer(manifest));
		await write(destination, 'src/routes/(app)/+layout.svelte', appLayout(manifest));
		await write(destination, 'src/routes/(app)/dashboard/+page.svelte', dashboardPage());
		await rm(join(destination, 'src/routes/(app)/dashboard/data.ts'), { force: true });
		await write(destination, 'src/lib/components/app-sidebar.svelte', appSidebar(manifest));
	} else {
		await rm(join(destination, 'src/routes/+page.server.ts'), { force: true });
		await write(destination, 'src/hooks.server.ts', prelaunchHooks());
		await write(destination, 'src/convex/schema.ts', prelaunchSchema());
		await write(
			destination,
			'src/convex/convex.config.ts',
			"import { defineApp } from 'convex/server';\nexport default defineApp();\n"
		);
		await write(
			destination,
			'src/convex/http.ts',
			"import { httpRouter } from 'convex/server';\nexport default httpRouter();\n"
		);
		await write(
			destination,
			'src/convex/_generated/api.d.ts',
			"import type * as waitlist from '../waitlist.js';\nimport type { ApiFromModules, FilterApi, FunctionReference } from 'convex/server';\ndeclare const fullApi: ApiFromModules<{ waitlist: typeof waitlist }>;\nexport declare const api: FilterApi<typeof fullApi, FunctionReference<any, 'public'>>;\nexport declare const internal: FilterApi<typeof fullApi, FunctionReference<any, 'internal'>>;\nexport declare const components: {};\n"
		);
	}
	await write(
		destination,
		'src/lib/profile.test.ts',
		`import { describe, expect, it } from 'vitest';\nimport { APP_NAME } from './constants';\ndescribe('generated profile', () => { it('uses the selected product identity', () => expect(APP_NAME).toBe(${JSON.stringify(manifest.product.name)})); });\n`
	);
}

async function allFiles(directory: string) {
	const files: Array<string> = [];
	const visit = async (path: string) => {
		for (const entry of await readdir(path, { withFileTypes: true })) {
			const target = join(path, entry.name);
			if (entry.isDirectory()) await visit(target);
			else if (entry.isFile()) files.push(target);
		}
	};
	if (await exists(directory)) await visit(directory);
	return files;
}

async function exists(path: string) {
	try {
		await stat(path);
		return true;
	} catch {
		return false;
	}
}

const importPattern = /(?:from\s*|import\s*\(|import\s*)['"]([^'"]+)['"]/g;

async function resolveImport(source: string, specifier: string, destination: string) {
	let base: string;
	if (specifier.startsWith('#lib/')) base = join(destination, 'src/lib', specifier.slice(5));
	else if (specifier.startsWith('#convex/'))
		base = join(destination, 'src/convex', specifier.slice(8));
	else if (specifier.startsWith('.')) base = resolve(dirname(source), specifier);
	else return null;
	const withoutJs = base.replace(/\.js$/, '');
	const candidates = [
		base,
		withoutJs,
		`${withoutJs}.ts`,
		`${withoutJs}.svelte`,
		`${withoutJs}.js`,
		join(withoutJs, 'index.ts'),
		join(withoutJs, 'index.svelte'),
		join(withoutJs, 'index.js')
	];
	for (const candidate of candidates) if (await exists(candidate)) return normalize(candidate);
	return null;
}

export async function pruneUnreachableLibraryFiles(destination: string) {
	const sourceFiles = await allFiles(join(destination, 'src'));
	const codeFiles = sourceFiles.filter((file) => ['.ts', '.js', '.svelte'].includes(extname(file)));
	const roots = codeFiles.filter(
		(file) =>
			!file.includes(`${join('src', 'lib')}/`) ||
			file.endsWith('profile.test.ts') ||
			file.includes(`${join('src', 'convex', '_generated')}/`)
	);
	for (const config of ['vite.config.ts']) {
		const path = join(destination, config);
		if (await exists(path)) roots.push(path);
	}
	const reachable = new Set<string>();
	const queue = [...roots];
	while (queue.length > 0) {
		const file = normalize(queue.pop()!);
		if (reachable.has(file)) continue;
		reachable.add(file);
		let content: string;
		try {
			content = await readFile(file, 'utf8');
		} catch {
			continue;
		}
		for (const match of content.matchAll(importPattern)) {
			const dependency = await resolveImport(file, match[1], destination);
			if (dependency && !reachable.has(dependency)) queue.push(dependency);
		}
	}
	for (const file of codeFiles) {
		if (file.includes(`${join('src', 'lib')}/`) && !reachable.has(normalize(file))) {
			await rm(file, { force: true });
		}
	}
}

function packageName(specifier: string) {
	if (specifier.startsWith('@')) return specifier.split('/').slice(0, 2).join('/');
	return specifier.split('/')[0];
}

export async function pruneUnusedDependencies(destination: string) {
	const packagePath = join(destination, 'package.json');
	interface TemplatePackageJson {
		dependencies?: Record<string, string>;
		devDependencies?: Record<string, string>;
		scripts?: Record<string, string>;
	}
	// SAFETY: the template package.json is committed and always parses.
	const packageJson = (await Bun.file(packagePath).json()) as TemplatePackageJson;
	const declaredDependencies = new Set([
		...Object.keys(packageJson.dependencies ?? {}),
		...Object.keys(packageJson.devDependencies ?? {})
	]);
	const analyzableExtensions = new Set([
		'.cjs',
		'.css',
		'.js',
		'.json',
		'.jsonc',
		'.mjs',
		'.svelte',
		'.ts'
	]);
	const files = [
		...(await allFiles(join(destination, 'src'))),
		...(await allFiles(join(destination, 'scripts'))),
		...(await allFiles(join(destination, 'e2e'))),
		// The vendored Oxlint plugin imports its runtime package from here.
		...(await allFiles(join(destination, 'tools')))
	].filter((file) => analyzableExtensions.has(extname(file)));
	for (const file of [
		'.oxfmtrc.json',
		'tsconfig.json',
		'vite.config.ts',
		'oxlint.config.ts',
		'playwright.config.ts'
	]) {
		const path = join(destination, file);
		if (await exists(path)) files.push(path);
	}
	const used = new Set<string>();
	const dependencyPattern = /(?:from\s*|import\s*\(|import\s*|url\()['"]([^'"$./][^'"]*)['"]/g;
	let usesNodeTypes = false;
	let usesTypeScript = false;
	for (const file of files) {
		let content: string;
		try {
			content = await readFile(file, 'utf8');
		} catch {
			continue;
		}
		for (const match of content.matchAll(dependencyPattern)) used.add(packageName(match[1]));
		for (const dependency of declaredDependencies) {
			if (content.includes(`'${dependency}'`) || content.includes(`"${dependency}"`)) {
				used.add(dependency);
			}
		}
		// Vitest loads this optional peer from its worker when a retained test selects
		// the Edge Runtime through either the file directive or the shared config.
		if (
			/@vitest-environment\s+edge-runtime\b|environment\s*:\s*['"]edge-runtime['"]/.test(content)
		) {
			used.add('@edge-runtime/vm');
		}
		if (/@vitest-environment\s+jsdom\b/.test(content)) used.add('jsdom');
		usesNodeTypes ||= /['"]node:[^'"]+['"]/.test(content);
		usesTypeScript ||= ['.ts', '.svelte'].includes(extname(file));
	}
	const scripts = Object.values(packageJson.scripts ?? {}).join('\n');
	const binaryOverrides = {
		'@playwright/test': ['playwright'],
		'@sveltejs/kit': ['svelte-kit'],
		'create-product-plate': ['create-product-plate', 'product-plate'],
		typescript: ['tsc', 'tsserver']
	} satisfies Record<string, string[]>;
	for (const dependency of declaredDependencies) {
		const defaultBinary = dependency.startsWith('@') ? dependency.split('/')[1] : dependency;
		// SAFETY: overrides only declare entries for known dependencies.
		const binaries = binaryOverrides[dependency as keyof typeof binaryOverrides] ?? [defaultBinary];
		for (const binary of binaries) {
			const escapedBinary = binary.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
			if (new RegExp(`(?:^|[\\s;&|()])${escapedBinary}(?=$|[\\s;&|()])`).test(scripts)) {
				used.add(dependency);
			}
		}
	}
	if (usesNodeTypes) used.add('@types/node');
	if (usesTypeScript) used.add('typescript');
	for (const group of [packageJson.dependencies, packageJson.devDependencies]) {
		if (!group) continue;
		for (const dependency of Object.keys(group)) {
			if (!used.has(dependency)) delete group[dependency];
		}
	}
	await writeFile(packagePath, `${JSON.stringify(packageJson, null, '\t')}\n`);
}

/**
 * Keeps only the `src/env.ts` variables that the remaining code imports from
 * `$app/env/*`, plus the Convex URL the root hooks need.
 */
export async function pruneEnvironmentVariables(destination: string) {
	const envPath = join(destination, 'src/env.ts');
	const used = new Set(['PUBLIC_CONVEX_URL']);
	const importedNames = /import\s*\{([^}]*)\}\s*from\s*'\$app\/env\/(?:private|public)'/g;
	for (const file of await allFiles(join(destination, 'src'))) {
		if (file === envPath || !['.ts', '.js', '.svelte'].includes(extname(file))) continue;
		for (const match of (await readFile(file, 'utf8')).matchAll(importedNames)) {
			for (const name of match[1].split(',')) if (name.trim()) used.add(name.trim());
		}
	}
	const content = await readFile(envPath, 'utf8');
	const marker = 'export const variables = defineEnvVars({\n';
	const start = content.indexOf(marker);
	const end = content.lastIndexOf('\n});');
	const kept: Array<string> = [];
	let keep = true;
	for (const line of content.slice(start + marker.length, end).split('\n')) {
		const entry = /^\t([A-Z][A-Z0-9_]*):/.exec(line);
		if (entry) keep = used.has(entry[1]);
		if (keep) kept.push(line);
	}
	// The last kept entry must not end with a trailing comma.
	kept[kept.length - 1] = kept[kept.length - 1].replace(/,$/, '');
	const body = kept.join('\n');
	let helpers = content.slice(0, start);
	for (const block of helpers.match(/(?:\/\*\*[^\n]*\*\/\n)?function \w+\([\s\S]*?\n\}\n\n/g) ??
		[]) {
		const name = /function (\w+)\(/.exec(block)?.[1] ?? '';
		const others = helpers.replace(block, '') + body;
		if (!new RegExp(`\\b${name}\\b`).test(others)) helpers = helpers.replace(block, '');
	}
	await writeFile(envPath, `${helpers}${marker}${body}${content.slice(end)}`);
}

// Every profile ships the email service, so this runs even without sign-in.
export async function stripDemoEmailCheck(destination: string) {
	const emailServicePath = join(destination, 'src/lib/email/service.ts');
	if (!(await exists(emailServicePath))) return;
	const content = await readFile(emailServicePath, 'utf8');
	await writeFile(
		emailServicePath,
		content
			.replace("import { isDemoAccountEmail } from '../demo-account.js';\n", '')
			.replace(
				/\t\/\/ Demo accounts have made-up addresses[^\n]*\n\tif \(isDemoAccountEmail\(options\.to\)\) return [^\n]*\n/,
				''
			)
	);
}

export async function stripGeneratedDemoCode(destination: string) {
	const schemaPath = join(destination, 'src/convex/schema.ts');
	if (await exists(schemaPath)) {
		let content = await readFile(schemaPath, 'utf8');
		content = content
			.replace(
				/\t\tisDemo: v\.optional\(v\.boolean\(\)\),\n\t\tdemoExpiresAt: v\.optional\(v\.number\(\)\),\n/,
				''
			)
			.replace(/\n\t\t\.index\('by_demo_and_expiry', \['isDemo', 'demoExpiresAt'\]\)/, '')
			.replace(
				/\t?demoCreationLimits: defineTable\([\s\S]*?\.index\('by_updatedAt', \['updatedAt'\]\),\n/,
				''
			)
			.replace(
				/\t?waitlistSubscribers: defineTable\([\s\S]*?\.index\('by_status_and_createdAt', \['status', 'createdAt'\]\),\n/,
				''
			)
			.replace(
				/\t?waitlistRateLimits: defineTable\([\s\S]*?\.index\('by_updatedAt', \['updatedAt'\]\),\n/,
				''
			);
		await writeFile(schemaPath, content);
	}
	const userProfilesPath = join(destination, 'src/convex/userProfiles.ts');
	if (await exists(userProfilesPath)) {
		let content = await readFile(userProfilesPath, 'utf8');
		content = content
			.replace("import { DEMO_PROFILE, isDemoAccountEmail } from '../lib/demo-account.js';\n", '')
			.replace(
				/\tisDemo: v\.optional\(v\.boolean\(\)\),\n\tdemoExpiresAt: v\.optional\(v\.number\(\)\),\n/,
				''
			)
			.replace(
				/export const ensureDemoProfile = mutation\([\s\S]*?\n\}\);\n\nexport const updateCurrent/,
				'export const updateCurrent'
			);
		await writeFile(userProfilesPath, content);
	}
	const organizationsPath = join(destination, 'src/convex/organizations.ts');
	if (await exists(organizationsPath)) {
		let content = await readFile(organizationsPath, 'utf8');
		content = content
			.replace("import { isDemoAccountEmail } from '../lib/demo-account.js';\n", '')
			.replace(
				/\t\tconst profile = await getProfile\(ctx, user\._id\);\n\t\tif \(profile\?\.isDemo\) (?:return null|throw new Error\('[^']+'\));\n/g,
				''
			)
			.replace(
				/\t\tif \(isDemoAccountEmail\(user\.email\)\) \{\n\t\t\tthrow new Error\('[^']+'\);\n\t\t\}\n/g,
				''
			);
		await writeFile(organizationsPath, content);
	}
	const storagePath = join(destination, 'src/convex/storage.ts');
	if (await exists(storagePath)) {
		let content = await readFile(storagePath, 'utf8');
		content = content
			.replace(
				/\t\tconst profile = await ctx\.db[\s\S]*?\.first\(\);\n\t\tconst uploadLimit = profile\?\.isDemo \? 3 : MAX_UPLOAD_URLS_PER_DAY;\n/,
				''
			)
			.replace(/>= uploadLimit/, '>= MAX_UPLOAD_URLS_PER_DAY');
		await writeFile(storagePath, content);
	}
	const chatPath = join(destination, 'src/convex/chat.ts');
	if (await exists(chatPath)) {
		let content = await readFile(chatPath, 'utf8');
		content = content
			.replace('const DEMO_CHAT_REQUESTS_PER_HOUR = 3;\n', '')
			.replace(
				/\t\tconst profile = await ctx\.db[\s\S]*?\.first\(\);\n\t\tconst requestLimit = profile\?\.isDemo \? DEMO_CHAT_REQUESTS_PER_HOUR : CHAT_REQUESTS_PER_HOUR;\n/,
				''
			)
			.replace(/requestLimit/g, 'CHAT_REQUESTS_PER_HOUR');
		await writeFile(chatPath, content);
	}
	const lifecyclePath = join(destination, 'src/convex/lifecycle.ts');
	if (await exists(lifecyclePath)) {
		let content = await readFile(lifecyclePath, 'utf8');
		content = content
			.replace(/\nexport const expireDemoAccounts = internalAction\([\s\S]*?\n\}\);\n?/, '\n')
			.replace(/\nexport const listExpiredDemoUsers = internalQuery\([\s\S]*?\n\}\);\n?/, '\n')
			.replace(
				"import {\n\tinternalAction,\n\tinternalMutation,\n\tinternalQuery,\n\ttype MutationCtx\n} from './_generated/server';",
				"import { internalMutation, type MutationCtx } from './_generated/server';"
			)
			.replace(
				"import { components, internal } from './_generated/api';",
				"import { internal } from './_generated/api';"
			);
		await writeFile(lifecyclePath, content);
	}
	const cronsPath = join(destination, 'src/convex/crons.ts');
	if (await exists(cronsPath)) {
		let content = await readFile(cronsPath, 'utf8');
		content = content
			// The formatted template splits the call across lines; older templates keep it inline.
			.replace(
				/crons\.interval\(\s*'expire disposable demo accounts',\s*\{ hours: 1 \},\s*(?:internal\.lifecycle\.expireDemoAccounts|expireDemoAccountsRef),\s*\{\}\s*\);\n/g,
				''
			);
		await writeFile(cronsPath, content);
	}
	const maintenancePath = join(destination, 'src/convex/maintenance.ts');
	if (await exists(maintenancePath)) {
		let content = await readFile(maintenancePath, 'utf8');
		content = content.replace(
			/\n\t\t\tawait ctx\.db\n\t\t\t\t\.query\('demoCreationLimits'\)[\s\S]*?\.take\(25\),/,
			''
		);
		await writeFile(maintenancePath, content);
	}
	const workspacePath = join(destination, 'src/routes/(app)/workspace/+page.svelte');
	if (await exists(workspacePath)) {
		let content = await readFile(workspacePath, 'utf8');
		content = content
			.replace("\timport { isDemoAccountEmail } from '#lib/demo-account.js';\n", '')
			.replace(
				/\n\tlet isDemo = \$derived\(isDemoAccountEmail\(clientCurrentUser\?\.email\)\);/,
				''
			)
			.replace(/administration && !isDemo/g, 'administration');
		await writeFile(workspacePath, content);
	}
}
