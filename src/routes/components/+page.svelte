<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import { resolve } from '$app/paths';
	import LandingNav from '#lib/components/landing/landing-nav.svelte';
	import LandingFooter from '#lib/components/landing/landing-footer.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import { APP_DESCRIPTION, APP_NAME, APP_URL } from '#lib/constants.ts';
	import { categories } from './registry';

	const to = { home: resolve('/'), hero: resolve('components/hero') };
</script>

<svelte:head>
	<title>Components | {APP_NAME}</title>
	<meta name="description" content={APP_DESCRIPTION} />
	<link rel="canonical" href={`${APP_URL}/components`} />
</svelte:head>

<a
	href="#main-content"
	class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:shadow-lg"
>
	Skip to content
</a>

<div class="min-h-screen bg-background text-foreground">
	<LandingNav active="components" />

	<main id="main-content">
		<section class="border-b bg-muted/30 py-12 sm:py-16">
			<div class="mx-auto max-w-7xl px-6">
				<h1 class="max-w-2xl text-3xl font-semibold text-balance sm:text-4xl">
					Reusable landing sections
				</h1>
				<p class="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
					Svelte sections that ship with {APP_NAME}. Copy, remove, or reshape them for your product.
					Names, quotes, and numbers in the previews are placeholders.
				</p>
				<div class="mt-6 flex flex-wrap gap-3">
					<Button href={to.hero} size="lg">
						Browse variants
						<ArrowRightIcon data-icon="inline-end" />
					</Button>
					<Button href={to.home} variant="outline" size="lg">Back to landing page</Button>
				</div>
			</div>
		</section>

		<section class="py-12 sm:py-16">
			<div class="mx-auto max-w-7xl px-6">
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each categories as category (category.id)}
						<a href={resolve(`components/${category.id}`)} class="category-card">
							<div class="category-card-top">
								<h2>{category.title}</h2>
								<ArrowRightIcon class="size-4 transition-transform" />
							</div>
							<p class="category-blurb">{category.blurb}</p>
							<p class="category-count">
								{category.components.length} variant{category.components.length === 1 ? '' : 's'}
							</p>
						</a>
					{/each}
				</div>
			</div>
		</section>
	</main>

	<LandingFooter />
</div>

<style>
	.category-card {
		display: grid;
		gap: 0.7rem;
		content-visibility: auto;
		border: 1px solid var(--border);
		border-radius: 0.9rem;
		background: var(--card);
		padding: 1.5rem;
		box-shadow: 0 1px 2px color-mix(in oklch, var(--foreground) 5%, transparent);
		transition:
			border-color 140ms ease,
			box-shadow 140ms ease;
	}

	.category-card:hover {
		border-color: color-mix(in oklch, var(--foreground) 22%, transparent);
		box-shadow: 0 8px 24px color-mix(in oklch, var(--foreground) 8%, transparent);
	}

	.category-card:hover :global([data-icon='inline-end']) {
		transform: translateX(2px);
	}

	.category-card-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.category-card h2 {
		margin: 0;
		font-size: 1rem;
		font-weight: 650;
	}

	.category-blurb {
		color: var(--muted-foreground);
		font-size: 0.92rem;
		line-height: 1.6;
	}

	.category-count {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--muted-foreground);
	}
</style>
