<script lang="ts">
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import CheckIcon from '@lucide/svelte/icons/check';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import { onMount, tick } from 'svelte';
	import LandingNav from '#lib/components/landing/landing-nav.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { APP_NAME, APP_URL } from '#lib/constants.js';
	import {
		defaultThemePreset,
		encodeThemePreset,
		getThemeCss,
		parseThemePreset,
		themePresetChangeEvent,
		themePresetStorageKey,
		type ThemePreset
	} from '#lib/theme-builder.js';
	import ThemeControls from './theme-controls.svelte';
	import ThemePreview from './theme-preview.svelte';

	type CopyKind = 'css' | 'preset' | 'share';

	let config = $state<ThemePreset>({ ...defaultThemePreset });
	let copied = $state<CopyKind | null>(null);
	let copyError = $state('');
	let cssOpen = $state(false);
	let cssElement = $state<HTMLElement>();
	let hasLoadedStoredTheme = $state(false);

	let presetCode = $derived(encodeThemePreset(config));
	let cssCode = $derived(getThemeCss(config));
	let shareUrl = $derived(
		browser ? `${location.origin}${resolve('theme-builder')}?preset=${presetCode}` : ''
	);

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
		if (!(await writeClipboard(value))) {
			const selected = kind === 'css' && (await selectCss());
			copyError = selected
				? 'Clipboard blocked here. The CSS is selected below for manual copy.'
				: 'Clipboard blocked here. Copy the text manually.';
			return;
		}

		copyError = '';
		copied = kind;
		setTimeout(() => {
			if (copied === kind) copied = null;
		}, 1600);
	}

	onMount(() => {
		const queryPreset = page.url.searchParams.get('preset');
		const parsedPreset = parseThemePreset(
			queryPreset ?? localStorage.getItem(themePresetStorageKey)
		);
		if (parsedPreset) config = parsedPreset;

		hasLoadedStoredTheme = true;
	});

	$effect(() => {
		if (!hasLoadedStoredTheme) return;

		localStorage.setItem(themePresetStorageKey, presetCode);
		window.dispatchEvent(new CustomEvent(themePresetChangeEvent, { detail: presetCode }));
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

	<main
		class={['mx-auto max-w-6xl px-4 pb-20 sm:px-6', !hasLoadedStoredTheme && 'invisible']}
		aria-busy={!hasLoadedStoredTheme}
	>
		<header
			class="flex flex-col gap-5 pt-6 pb-5 sm:pt-10 lg:flex-row lg:items-end lg:justify-between lg:pb-10"
		>
			<div>
				<h1 class="text-2xl font-semibold sm:text-3xl">Theme builder</h1>
				<p class="mt-2 max-w-xl text-muted-foreground">
					Pick a style, colors, radius, and fonts. When it looks right, copy the CSS into
					<code class="font-mono text-sm">src/app.css</code>.
				</p>
			</div>
			<div class="flex flex-col gap-2">
				<div class="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:justify-end">
					<Button
						class="col-span-2 h-11 px-4 sm:col-span-1 lg:h-9"
						onclick={() => copyToClipboard('css', cssCode)}
					>
						{@render copyLabel('css', 'Copy CSS')}
					</Button>
					<Button
						variant="outline"
						class="h-11 px-4 lg:h-9"
						onclick={() => copyToClipboard('preset', `--preset ${presetCode}`)}
					>
						{@render copyLabel('preset', 'Copy preset')}
					</Button>
					<Button
						variant="outline"
						class="h-11 px-4 lg:h-9"
						onclick={() => copyToClipboard('share', shareUrl)}
					>
						{@render copyLabel('share', 'Copy link')}
					</Button>
				</div>
				{#if copyError}
					<p role="status" class="text-sm text-destructive">{copyError}</p>
				{/if}
			</div>
		</header>

		<div
			class="flex flex-col gap-8 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-12"
		>
			<section
				aria-label="Theme preview"
				class="sticky top-16 z-10 -mx-4 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-24 lg:order-2 lg:mx-0 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none"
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
					<pre><code bind:this={cssElement}>{cssCode}</code></pre>
				</details>
			</div>
		</div>
	</main>
</div>

<style>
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
