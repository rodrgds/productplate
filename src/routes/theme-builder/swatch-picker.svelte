<script lang="ts" generics="Value extends string">
	interface Props {
		label: string;
		options: readonly Value[];
		meta: Record<Value, { name: string; color: string }>;
		/** Draws each option as its actual color stops instead of one dot. */
		stops?: Record<Value, readonly string[]>;
		value: Value;
	}

	let { label, options, meta, stops, value = $bindable() }: Props = $props();
	const id = $props.id();

	function stopsBackground(colors: readonly string[]) {
		const width = 100 / colors.length;
		const segments = colors.map(
			(color, index) => `${color} ${index * width}% ${(index + 1) * width}%`
		);
		return `linear-gradient(to right, ${segments.join(', ')})`;
	}
</script>

<div class="flex flex-col gap-2">
	<div class="flex items-baseline justify-between gap-3">
		<span {id} class="text-sm font-medium">{label}</span>
		<span class="text-sm text-muted-foreground">{meta[value].name}</span>
	</div>
	<div role="group" aria-labelledby={id} class={['swatches', stops && 'wide']}>
		{#each options as option (option)}
			<button
				type="button"
				class="swatch"
				title={meta[option].name}
				aria-label={meta[option].name}
				aria-pressed={value === option}
				onclick={() => (value = option)}
			>
				<span style:background={stops ? stopsBackground(stops[option]) : meta[option].color}></span>
			</button>
		{/each}
	</div>
</div>

<style>
	.swatches {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(2.75rem, 1fr));
	}

	.swatches.wide {
		grid-template-columns: repeat(auto-fill, minmax(3.5rem, 1fr));
	}

	.swatch {
		display: grid;
		aspect-ratio: 1;
		place-items: center;
		border-radius: 999px;
	}

	.swatch span {
		width: 1.5rem;
		height: 1.5rem;
		border-radius: 999px;
		box-shadow: inset 0 0 0 1px color-mix(in oklch, var(--foreground) 14%, transparent);
		transition: transform 120ms ease;
	}

	.wide .swatch {
		aspect-ratio: auto;
		min-height: 2.75rem;
	}

	.wide .swatch span {
		width: 2.75rem;
		height: 1.25rem;
	}

	.swatch:hover span {
		transform: scale(1.1);
	}

	.swatch:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: -2px;
	}

	.swatch[aria-pressed='true'] span {
		box-shadow:
			0 0 0 2px var(--background),
			0 0 0 4px var(--foreground);
	}

	@media (prefers-reduced-motion: reduce) {
		.swatch span {
			transition: none;
		}
	}

	@media (min-width: 64rem) {
		.swatches {
			grid-template-columns: repeat(auto-fill, minmax(2.25rem, 1fr));
		}

		.swatches.wide {
			grid-template-columns: repeat(auto-fill, minmax(3.25rem, 1fr));
		}

		.wide .swatch {
			min-height: 2.25rem;
		}

		.wide .swatch span {
			width: 2.5rem;
		}
	}
</style>
