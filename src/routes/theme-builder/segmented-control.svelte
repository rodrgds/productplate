<script lang="ts" generics="Value extends string">
	interface Option {
		value: Value;
		label: string;
	}

	interface Props {
		label: string;
		options: readonly Option[];
		value: Value;
	}

	let { label, options, value = $bindable() }: Props = $props();
	const id = $props.id();
</script>

<div class="flex flex-col gap-2">
	<span {id} class="text-sm font-medium">{label}</span>
	<div
		role="group"
		aria-labelledby={id}
		class="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-muted p-1"
	>
		{#each options as option (option.value)}
			<button
				type="button"
				class="segment"
				aria-pressed={value === option.value}
				onclick={() => (value = option.value)}
			>
				{option.label}
			</button>
		{/each}
	</div>
</div>

<style>
	.segment {
		min-width: 0;
		min-height: 2.75rem;
		border-radius: calc(var(--radius) - 0.2rem);
		padding-inline: 0.25rem;
		font-size: 0.8125rem;
		font-weight: 500;
		color: var(--muted-foreground);
		transition:
			background-color 120ms ease,
			color 120ms ease;
	}

	.segment:hover {
		color: var(--foreground);
	}

	.segment:focus-visible {
		outline: 2px solid var(--ring);
		outline-offset: 1px;
	}

	.segment[aria-pressed='true'] {
		background: var(--background);
		color: var(--foreground);
		box-shadow: 0 1px 2px color-mix(in oklch, var(--foreground) 12%, transparent);
	}

	@media (min-width: 64rem) {
		.segment {
			min-height: 2rem;
		}
	}
</style>
