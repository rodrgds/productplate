<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { getPreviewStyle, type ThemePreset } from '#lib/theme-builder.js';

	interface Props {
		config: ThemePreset;
		scheme: 'light' | 'dark';
	}

	let { config, scheme }: Props = $props();

	const bars = [
		{ plan: 'Free', value: 46 },
		{ plan: 'Starter', value: 72 },
		{ plan: 'Pro', value: 94 },
		{ plan: 'Team', value: 60 },
		{ plan: 'Scale', value: 38 }
	] as const;
	const menuItems = ['Overview', 'Customers', 'Billing'] as const;

	let style = $derived(
		`${getPreviewStyle(config, scheme)}; color-scheme: ${scheme}; font-family: var(--pp-theme-font);`
	);
</script>

<figure class="preview" class:dark={scheme === 'dark'} {style}>
	<figcaption class="sr-only">{scheme === 'dark' ? 'Dark' : 'Light'} preview</figcaption>
	<div class="preview-body" inert>
		<div class="preview-card">
			<div class="flex items-start justify-between gap-2">
				<div class="min-w-0">
					<p class="hidden truncate text-xs text-muted-foreground lg:block">Monthly revenue</p>
					<p class="preview-heading truncate text-base font-semibold lg:text-2xl">$12,480</p>
				</div>
				<Badge>+8.2%</Badge>
			</div>
			<div class="preview-chart" aria-hidden="true">
				{#each bars as bar, index (bar.plan)}
					<span style:height="{bar.value}%" style:background="var(--chart-{index + 1})"></span>
				{/each}
			</div>
		</div>

		<div class="preview-extra">
			<div class="preview-menu">
				{#each menuItems as item, index (item)}
					<span class:active={index === 0}>{item}</span>
				{/each}
			</div>
			<div class="preview-actions">
				<div class="preview-badges">
					<Badge variant="secondary">Trial</Badge>
					<Badge variant="outline">Draft</Badge>
				</div>
				<div class="flex gap-1.5 lg:gap-2">
					<Button size="sm">Invite</Button>
					<Button size="sm" variant="outline">Cancel</Button>
				</div>
			</div>
		</div>

		<div class="preview-extra-form">
			<Input value="founder@acme.test" readonly aria-label="Sample email" />
		</div>
	</div>
</figure>

<style>
	.preview {
		min-width: 0;
		overflow: hidden;
		border: 1px solid var(--border);
		border-radius: calc(var(--radius) + 0.25rem);
		background: var(--background);
		color: var(--foreground);
	}

	.preview-body {
		display: flex;
		flex-direction: column;
		gap: var(--pp-theme-section-gap, 1rem);
		padding: 0.5rem;
	}

	.preview-card {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		border: var(--pp-theme-border-width, 1px) solid var(--border);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--card-foreground);
		padding: calc(var(--pp-theme-card-padding, 1rem) * 0.75);
		box-shadow: 0 1px 3px
			color-mix(in oklch, var(--foreground) var(--pp-theme-shadow-alpha, 8%), transparent);
	}

	.preview-heading {
		font-family: var(--pp-theme-heading-font);
		line-height: 1.2;
	}

	.preview-chart {
		display: flex;
		height: 2.25rem;
		align-items: flex-end;
		gap: 0.35rem;
	}

	.preview-chart span {
		flex: 1;
		border-radius: min(var(--radius), 0.25rem) min(var(--radius), 0.25rem) 0 0;
	}

	/* Phones get one menu row and the button pair, so Navigation and radius changes stay visible. */
	.preview-extra {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.preview-extra-form,
	.preview-badges {
		display: none;
	}

	.preview-menu {
		display: flex;
		gap: 0.15rem;
		overflow: hidden;
		border: 1px solid var(--sidebar-border);
		border-radius: var(--radius);
		background: var(--sidebar);
		color: var(--sidebar-foreground);
		padding: 0.2rem;
		font-size: 0.7rem;
	}

	.preview-menu span {
		flex-shrink: 0;
		border-radius: calc(var(--radius) - 0.2rem);
		padding: 0.2rem 0.4rem;
	}

	/* The preview is inert, so its sample buttons skip the global touch-target minimum. */
	.preview-actions :global([data-slot='button']) {
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	.preview-menu span.active {
		background: var(--sidebar-accent);
		color: var(--sidebar-accent-foreground);
		font-weight: 500;
	}

	@media (min-width: 64rem) {
		.preview-body {
			padding: 1rem;
		}

		.preview-card {
			padding: var(--pp-theme-card-padding, 1rem);
		}

		.preview-chart {
			height: 6rem;
		}

		.preview-extra {
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.75rem;
		}

		.preview-menu {
			flex-direction: column;
			padding: 0.35rem;
			font-size: 0.8rem;
		}

		.preview-menu span {
			padding: 0.3rem 0.5rem;
		}

		.preview-actions {
			display: flex;
			flex-direction: column;
			justify-content: space-between;
			gap: 0.5rem;
		}

		.preview-actions :global([data-slot='button']) {
			flex: none;
		}

		.preview-badges {
			display: flex;
			flex-wrap: wrap;
			gap: 0.375rem;
		}

		.preview-extra-form {
			display: block;
		}
	}
</style>
