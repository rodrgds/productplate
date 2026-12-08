<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { ModeWatcher } from 'mode-watcher';
	import { createSvelteAuthClient } from '@mmailaender/convex-better-auth-svelte/svelte';
	import { authClient } from '#lib/auth-client.ts';
	import {
		APP_KEYWORDS,
		APP_NAME,
		APP_OG_IMAGE_URL,
		APP_THEME_COLOR,
		APP_TWITTER_CARD
	} from '#lib/constants.ts';
	import ThemeRuntime from '#lib/components/theme-runtime.svelte';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { soundPreferences } from '#lib/sound-preferences.svelte.js';
	import AnalyticsConsent from '#lib/components/analytics-consent.svelte';
	import { colorSchemeScript } from '#lib/color-scheme.ts';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	createSvelteAuthClient({
		authClient,
		getServerState: () => ({ isAuthenticated: data.isAuthenticated })
	});

	onMount(() => soundPreferences.initialize());
</script>

<svelte:head>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- static script, allowed by CSP hash -->
	{@html `<script>${colorSchemeScript}</` + 'script>'}
	<meta name="keywords" content={APP_KEYWORDS.join(', ')} />
	<meta name="application-name" content={APP_NAME} />
	<meta name="theme-color" content={APP_THEME_COLOR} />
	<meta name="apple-mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
	<meta name="apple-mobile-web-app-title" content={APP_NAME} />
	<link rel="icon" href={favicon} />
	<meta property="og:site_name" content={APP_NAME} />
	<meta property="og:image" content={APP_OG_IMAGE_URL} />
	<meta property="og:image:secure_url" content={APP_OG_IMAGE_URL} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Product Plate SvelteKit product starter" />
	<meta name="twitter:card" content={APP_TWITTER_CARD} />
	<meta name="twitter:image" content={APP_OG_IMAGE_URL} />
	<meta name="twitter:image:alt" content="Product Plate SvelteKit product starter" />
</svelte:head>

<ModeWatcher disableHeadScriptInjection />
<ThemeRuntime />
<Toaster richColors />
<AnalyticsConsent />

{@render children?.()}
