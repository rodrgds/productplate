<script lang="ts">
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import { resetMode, setMode, userPrefersMode } from 'mode-watcher';
	import { onMount, tick } from 'svelte';
	import LandingNav from '#lib/components/landing/landing-nav.svelte';
	import {
		clearSiteThemePreview,
		setSiteThemePreview,
		siteThemePreview
	} from '#lib/components/theme-runtime.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { APP_NAME, APP_URL } from '#lib/constants.js';
	import {
		defaultThemePreset,
		encodeThemePreset,
		getThemeCss,
		parseThemePreset,
		type ThemePreset
	} from '#lib/theme-builder.js';
	import SegmentedControl from './segmented-control.svelte';
	import ThemeControls from './theme-controls.svelte';
	import ThemePreview from './theme-preview.svelte';

	type CopyKind = 'css' | 'share';

	const themeGuideUrl = 'https://github.com/rodrgds/productplate/blob/main/docs/themes.md';
	const modeOptions = [
		{ value: 'light', label: 'Light' },
		{ value: 'dark', label: 'Dark' },
		{ value: 'system', label: 'System' }
	] as const;
	const copiedMessages = {
		css: 'CSS copied. Replace the :root and .dark blocks in src/app.css with it.',
		share: 'Link copied. It opens the builder with this theme.'
	} as const satisfies Record<CopyKind, string>;

	const initialUrlPreset = parseThemePreset(page.url.searchParams.get('preset'));
	let config = $state<ThemePreset>(
		initialUrlPreset ? { ...initialUrlPreset } : { ...defaultThemePreset }
	);
	let copied = $state<CopyKind | null>(null);
	let copyError = $state('');
	let cssOpen = $state(false);
	let cssElement = $state<HTMLElement>();
	let hasLoadedStoredTheme = $state(false);
	let copyResetTimer: ReturnType<typeof setTimeout> | undefined;

	let presetCode = $derived(encodeThemePreset(config));
	let cssCode = $derived(getThemeCss(config));
	let shareUrl = $derived(
		browser ? `${location.origin}${resolve('theme-builder')}?preset=${presetCode}` : ''
	);
	let sitePreviewOn = $derived(siteThemePreview.code !== null);
	let copyStatus = $derived(copyError || (copied ? copiedMessages[copied] : ''));

	function copyWithSelection(value: string) {
		const textarea = document.createElement('textarea');
		textarea.value = value;
		textarea.setAttribute('readonly', '');
		textarea.style.position = 'fixed';
		textarea.style.inset = '0 auto auto -9999px';
		textarea.style.opacity = '0';
		document.body.appendChild(textarea);
		textarea.focus({ preventScroll: true });
		textarea.select();
		textarea.setSelectionRange(0, value.length);

		try {
			return document.execCommand('copy');
		} finally {
			textarea.remove();
		}
	}

	async function writeClipboard(value: string) {
		if (copyWithSelection(value)) return true;
		if (!navigator.clipboard?.writeText) return false;

		try {
			await navigator.clipboard.writeText(value);
			return true;
		} catch {
			return false;
		}
	}

	async function selectCss() {
		cssOpen = true;
		await tick();
		if (!cssElement) return false;

		const range = document.createRange();
		range.selectNodeContents(cssElement);
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
		return true;
	}

	async function copyToClipboard(kind: CopyKind, value: string) {
		clearTimeout(copyResetTimer);
		copied = null;
		if (!(await writeClipboard(value))) {
			const selected = kind === 'css' && (await selectCss());
			copyError = selected
				? 'Clipboard blocked here. The CSS is selected below, so copy it with your keyboard.'
				: `Clipboard blocked here. Copy this link: ${value}`;
			return;
		}

		copyError = '';
		copied = kind;
		copyResetTimer = setTimeout(() => (copied = null), 4000);
	}

	function updateMode(value: (typeof modeOptions)[number]['value']) {
		if (value === 'system') resetMode();
		else setMode(value);
	}

	function setSitePreview(on: boolean) {
		if (on) setSiteThemePreview(presetCode);
		else clearSiteThemePreview();
	}

	onMount(() => {
		if (!initialUrlPreset) {
			const storedPreset = parseThemePreset(siteThemePreview.code);
			if (storedPreset) config = storedPreset;
		}

		hasLoadedStoredTheme = true;
		return () => clearTimeout(copyResetTimer);
	});

	// While the visitor previews on the whole site, the site follows every change in the builder.
	$effect(() => {
		if (hasLoadedStoredTheme && sitePreviewOn && siteThemePreview.code !== presetCode) {
			setSiteThemePreview(presetCode);
		}
	});
</script>

<svelte:head>
	<title>Theme Builder | {APP_NAME}</title>
	<meta
		name="description"
		content="Pick a style, colors, radius, and fonts, preview them in light and dark, and copy the CSS tokens."
	/>
	<link rel="canonical" href={`${APP_URL}/theme-builder`} />
</svelte:head>

{#snippet copyLabel(kind: CopyKind, label: string)}
	{#if copied === kind}
		<CheckIcon data-icon="inline-start" />Copied
	{:else}
		<CopyIcon data-icon="inline-start" />{label}
	{/if}
{/snippet}

<div class="min-h-screen bg-background text-foreground">
	<LandingNav active="theme-builder" />

	<main class="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
		<header
			class="flex flex-col gap-6 pt-6 pb-6 sm:pt-10 lg:flex-row lg:items-start lg:justify-between lg:gap-10 lg:pb-10"
		>
			<div>
				<h1 class="text-2xl font-semibold sm:text-3xl">Theme builder</h1>
				<p class="mt-2 max-w-xl text-muted-foreground">
					Pick a style, colors, radius, and fonts. Then copy the CSS and replace the
					<code class="font-mono text-sm">:root</code> and
					<code class="font-mono text-sm">.dark</code> blocks in
					<code class="font-mono text-sm">src/app.css</code> with it.
					<a
						href={themeGuideUrl}
						class="font-medium text-foreground underline underline-offset-4 hover:no-underline"
						>Read the theme guide</a
					>.
				</p>
			</div>
			<div class="flex flex-col gap-4 lg:w-80 lg:shrink-0">
				<div class="flex flex-col gap-2">
					<div class="grid grid-cols-2 gap-2">
						<Button class="h-11 px-4 lg:h-9" onclick={() => copyToClipboard('css', cssCode)}>
							{@render copyLabel('css', 'Copy CSS')}
						</Button>
						<Button
							variant="outline"
							class="h-11 px-4 lg:h-9"
							onclick={() => copyToClipboard('share', shareUrl)}
						>
							{@render copyLabel('share', 'Copy link')}
						</Button>
					</div>
					<p
						role="status"
						class={[
							'text-sm empty:hidden',
							copyError ? 'text-destructive' : 'text-muted-foreground'
						]}
					>
						{copyStatus}
					</p>
				</div>
				<div class="flex min-h-11 items-center justify-between gap-3">
					<Label for="site-preview" class="flex-col items-start gap-0.5">
						<span id="site-preview-label">Preview on the whole site</span>
						<span id="site-preview-hint" class="text-xs font-normal text-muted-foreground"
							>Stays on until you turn it off or reset it</span
						>
					</Label>
					<!-- The shared ui/switch styles a data-checked attribute that bits-ui does not set, so its state is invisible. -->
					<button
						id="site-preview"
						type="button"
						role="switch"
						class="site-switch"
						aria-labelledby="site-preview-label"
						aria-describedby="site-preview-hint"
						aria-checked={sitePreviewOn}
						disabled={!hasLoadedStoredTheme}
						onclick={() => setSitePreview(!sitePreviewOn)}
					>
						<span></span>
					</button>
				</div>
				<SegmentedControl
					label="Site mode"
					options={modeOptions}
					bind:value={() => userPrefersMode.current, updateMode}
				/>
			</div>
		</header>

		<div
			class="flex flex-col gap-8 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-12"
		>
			<section
				aria-label="Theme preview"
				class={[
					'sticky z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:order-2 lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none',
					sitePreviewOn ? 'top-25 lg:top-33' : 'top-16 lg:top-24'
				]}
			>
				<div class="grid grid-cols-2 gap-3 lg:gap-4">
					<ThemePreview {config} scheme="light" />
					<ThemePreview {config} scheme="dark" />
				</div>
				<p class="mt-3 hidden text-sm text-muted-foreground lg:block">
					Light and dark samples with preset <code class="font-mono">{presetCode}</code>.
				</p>
			</section>

			<div class="flex flex-col gap-10 lg:order-1">
				<ThemeControls bind:config {presetCode} />

				<details class="css-output" bind:open={cssOpen}>
					<summary>Show CSS</summary>
					<p class="mb-3 text-sm text-muted-foreground">
						Fonts apply once <code class="font-mono">body</code> uses
						<code class="font-mono">var(--pp-theme-font)</code> and headings use
						<code class="font-mono">var(--pp-theme-heading-font)</code>.
					</p>
					<pre><code bind:this={cssElement}>{cssCode}</code></pre>
				</details>
			</div>
		</div>
	</main>
</div>

<style>
	.site-switch {
		position: relative;
		display: inline-flex;
		width: 2.25rem;
		height: 1.25rem;
		flex-shrink: 0;
		align-items: center;
		border-radius: 999px;
		background: var(--input);
		padding: 0.125rem;
		transition: background-color 150ms ease;
	}

	/* Keeps the hit area at 44px tall without growing the drawn track. */
	.site-switch::after {
		position: absolute;
		inset: -0.75rem -0.5rem;
		content: '';
	}

	.site-switch span {
		width: 1rem;
		height: 1rem;
		border-radius: 999px;
		background: var(--background);
		box-shadow: 0 1px 2px color-mix(in oklch, var(--foreground) 20%, transparent);
		transition: transform 150ms ease;
	}

	.site-switch[aria-checked='true'] {
		background: var(--primary);
	}

	:global(.dark) .site-switch span {
		background: var(--foreground);
	}

	.site-switch[aria-checked='true'] span {
		background: var(--primary-foreground);
		transform: translateX(1rem);
	}

	.site-switch:focus-visible {
		outline: 3px solid color-mix(in oklch, var(--ring) 50%, transparent);
		outline-offset: 2px;
	}

	.site-switch:disabled {
		opacity: 0.5;
	}

	@media (prefers-reduced-motion: reduce) {
		.site-switch,
		.site-switch span {
			transition: none;
		}
	}

	.css-output summary {
		display: flex;
		min-height: 2.75rem;
		cursor: pointer;
		align-items: center;
		font-size: 0.875rem;
		font-weight: 500;
	}

	.css-output pre {
		max-height: 24rem;
		overflow: auto;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--muted);
		padding: 0.75rem;
		font-size: 0.75rem;
		line-height: 1.5;
	}
</style>
