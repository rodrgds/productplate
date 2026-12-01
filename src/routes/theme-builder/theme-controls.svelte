<script lang="ts">
	import Dice5Icon from '@lucide/svelte/icons/dice-5';
	import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
	import { toast } from 'svelte-sonner';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import {
		accentColorMeta,
		accentColors,
		accentColorsByHue,
		baseColorMeta,
		baseColors,
		baseColorsByHue,
		chartColorMeta,
		chartColors,
		chartColorsByHue,
		defaultThemePreset,
		encodeThemePreset,
		fontMeta,
		fonts,
		getChartStops,
		menuAccents,
		menuColors,
		parseThemePreset,
		radii,
		radiusMeta,
		themeStyleMeta,
		themeStyles,
		type ThemePreset
	} from '#lib/theme-builder.js';
	import SegmentedControl from './segmented-control.svelte';
	import SwatchPicker from './swatch-picker.svelte';

	interface Props {
		config: ThemePreset;
		presetCode: string;
	}

	let { config = $bindable(), presetCode }: Props = $props();

	const headingFonts = ['inherit', ...fonts] as const;
	// SAFETY: the entries cover every chart color, one per key.
	const chartStops = Object.fromEntries(
		chartColors.map((color) => [color, getChartStops(color)])
	) as Record<(typeof chartColors)[number], string[]>;
	const radiusOptions = radii.map((radius) => ({ value: radius, label: radiusMeta[radius].name }));
	const menuAccentOptions = [
		{ value: 'subtle', label: 'Subtle' },
		{ value: 'bold', label: 'Bold' }
	] as const satisfies readonly { value: (typeof menuAccents)[number]; label: string }[];
	const menuColorOptions = [
		{ value: 'default', label: 'Default' },
		{ value: 'inverted', label: 'Inverted' },
		{ value: 'translucent', label: 'Translucent' }
	] as const satisfies readonly { value: (typeof menuColors)[number]; label: string }[];
	const triggerClass = 'w-full data-[size=default]:h-11 lg:data-[size=default]:h-9';

	let presetInput = $state('');
	let presetError = $state('');

	function pick<const Values extends readonly string[]>(
		values: Values,
		value: string,
		fallback: Values[number]
	): Values[number] {
		return values.find((option) => option === value) ?? fallback;
	}

	function fontName(font: (typeof headingFonts)[number]) {
		return font === 'inherit' ? 'Same as body' : fontMeta[font].name;
	}

	function randomItem<Values extends readonly string[]>(values: Values): Values[number] {
		return values[Math.floor(Math.random() * values.length)]!;
	}

	function replaceWithUndo(next: ThemePreset, message: string) {
		const previous = $state.snapshot(config);
		if (encodeThemePreset(previous) === encodeThemePreset(next)) return;

		config = next;
		toast(message, {
			action: { label: 'Undo', onClick: () => (config = previous) }
		});
	}

	function randomize() {
		replaceWithUndo(
			{
				style: randomItem(themeStyles),
				baseColor: randomItem(baseColors),
				accentColor: randomItem(accentColors),
				chartColor: randomItem(chartColors),
				radius: randomItem(radii),
				font: randomItem(fonts),
				headingFont: randomItem(headingFonts),
				menuAccent: randomItem(menuAccents),
				menuColor: randomItem(menuColors)
			},
			'Theme randomized.'
		);
	}

	function reset() {
		presetInput = '';
		presetError = '';
		replaceWithUndo({ ...defaultThemePreset }, 'Theme reset to the default.');
	}

	function applyPreset(event: SubmitEvent) {
		event.preventDefault();
		const decoded = parseThemePreset(presetInput);
		if (!decoded) {
			presetError = 'Paste a preset code like p4Jb2.';
			return;
		}

		config = decoded;
		presetError = '';
	}
</script>

<section aria-label="Theme controls" class="grid gap-10 md:grid-cols-2 md:gap-x-10 lg:grid-cols-1">
	<div class="group-block">
		<h2>Style</h2>
		<div class="flex flex-col gap-2">
			<Label for="theme-style">Layout style</Label>
			<Select.Root
				type="single"
				bind:value={
					() => config.style, (value) => (config.style = pick(themeStyles, value, config.style))
				}
			>
				<Select.Trigger id="theme-style" class={triggerClass}>
					{themeStyleMeta[config.style].name}
				</Select.Trigger>
				<Select.Content>
					{#each themeStyles as style (style)}
						<Select.Item value={style} label={themeStyleMeta[style].name} />
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
	</div>

	<div class="group-block">
		<h2>Color</h2>
		<SwatchPicker
			label="Base"
			options={baseColorsByHue}
			meta={baseColorMeta}
			bind:value={config.baseColor}
		/>
		<SwatchPicker
			label="Accent"
			options={accentColorsByHue}
			meta={accentColorMeta}
			bind:value={config.accentColor}
		/>
		<SwatchPicker
			label="Charts"
			options={chartColorsByHue}
			meta={chartColorMeta}
			stops={chartStops}
			bind:value={config.chartColor}
		/>
	</div>

	<div class="group-block">
		<h2>Shape and type</h2>
		<SegmentedControl label="Radius" options={radiusOptions} bind:value={config.radius} />
		<div class="flex flex-col gap-2">
			<Label for="theme-font">Body font</Label>
			<Select.Root
				type="single"
				bind:value={() => config.font, (value) => (config.font = pick(fonts, value, config.font))}
			>
				<Select.Trigger id="theme-font" class={triggerClass}>
					<span style:font-family={fontMeta[config.font].value}>{fontMeta[config.font].name}</span>
				</Select.Trigger>
				<Select.Content>
					{#each fonts as font (font)}
						<Select.Item value={font} label={fontMeta[font].name}>
							<span style:font-family={fontMeta[font].value}>{fontMeta[font].name}</span>
						</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
		<div class="flex flex-col gap-2">
			<Label for="theme-heading-font">Heading font</Label>
			<Select.Root
				type="single"
				bind:value={
					() => config.headingFont,
					(value) => (config.headingFont = pick(headingFonts, value, config.headingFont))
				}
			>
				<Select.Trigger id="theme-heading-font" class={triggerClass}>
					{fontName(config.headingFont)}
				</Select.Trigger>
				<Select.Content>
					{#each headingFonts as font (font)}
						<Select.Item value={font} label={fontName(font)} />
					{/each}
				</Select.Content>
			</Select.Root>
		</div>
	</div>

	<div class="group-block">
		<h2>Navigation</h2>
		<SegmentedControl
			label="Active item"
			options={menuAccentOptions}
			bind:value={config.menuAccent}
		/>
		<SegmentedControl label="Menu color" options={menuColorOptions} bind:value={config.menuColor} />
	</div>

	<div class="group-block md:col-span-2 lg:col-span-1">
		<h2>Preset</h2>
		<form class="flex flex-col gap-2" onsubmit={applyPreset}>
			<Label for="preset-code">Open a preset code</Label>
			<div class="flex gap-2">
				<Input
					id="preset-code"
					class="h-11 lg:h-9"
					bind:value={presetInput}
					placeholder={presetCode}
					autocomplete="off"
					spellcheck="false"
					aria-invalid={presetError ? 'true' : undefined}
					aria-describedby={presetError ? 'preset-code-error' : undefined}
				/>
				<Button type="submit" variant="secondary" class="h-11 px-4 lg:h-9">Apply</Button>
			</div>
			{#if presetError}
				<p id="preset-code-error" role="alert" class="text-sm text-destructive">{presetError}</p>
			{:else}
				<p class="text-sm text-muted-foreground">
					This theme is <code class="font-mono text-foreground">{presetCode}</code>. Copy link
					shares it as a URL.
				</p>
			{/if}
		</form>
		<div class="flex gap-2">
			<Button variant="outline" class="h-11 flex-1 lg:h-9" onclick={randomize}>
				<Dice5Icon data-icon="inline-start" />
				Randomize
			</Button>
			<Button variant="outline" class="h-11 flex-1 lg:h-9" onclick={reset}>
				<RotateCcwIcon data-icon="inline-start" />
				Reset
			</Button>
		</div>
	</div>
</section>

<style>
	.group-block {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.group-block h2 {
		border-bottom: 1px solid var(--border);
		padding-bottom: 0.5rem;
		font-size: 0.75rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--muted-foreground);
	}
</style>
