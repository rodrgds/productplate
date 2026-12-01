<script lang="ts">
	import { resolve } from '$app/paths';
	import AppLogo from '#lib/components/app-logo.svelte';
	import { APP_NAME } from '#lib/constants.ts';

	interface Props {
		brand?: string;
	}

	const groups = [
		{
			title: 'Starter',
			links: [
				{ label: 'Home', href: resolve('/') },
				{ label: 'Docs', href: resolve('docs') },
				{ label: 'Changelog', href: resolve('changelog') }
			]
		},
		{
			title: 'Components',
			links: [
				{ label: 'All components', href: resolve('components') },
				{ label: 'Hero', href: resolve('components/hero') },
				{ label: 'Features', href: resolve('components/features') },
				{ label: 'Proof', href: resolve('components/proof') },
				{ label: 'Pricing', href: resolve('components/pricing') },
				{ label: 'FAQ', href: resolve('components/faq') }
			]
		},
		{
			title: 'Explore',
			links: [
				{ label: 'Theme builder', href: resolve('theme-builder') },
				{ label: 'Live demo', href: resolve('auth/demo') },
				{ label: 'Sign up', href: resolve('auth/sign-up') },
				{ label: 'Sign in', href: resolve('auth/sign-in') }
			]
		}
	] as const;

	let { brand = APP_NAME }: Props = $props();
</script>

<footer class="border-t py-12">
	<div class="mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-[1fr_1.4fr]">
		<div>
			<a href={resolve('/')} class="flex items-center gap-3 font-semibold tracking-tight">
				<AppLogo class="size-8 rounded-lg" />
				<span>{brand}</span>
			</a>
			<p class="mt-4 max-w-md text-sm leading-6 text-muted-foreground">
				A reusable Svelte landing library for founders who want source files, not a sealed kit.
			</p>
		</div>

		<div class="grid gap-8 sm:grid-cols-3">
			{#each groups as group (group.title)}
				<div>
					<p class="text-sm font-semibold">{group.title}</p>
					<ul class="mt-4 grid gap-3">
						{#each group.links as link (link.label)}
							<li>
								<a
									href={link.href}
									class="text-sm text-muted-foreground transition-colors hover:text-foreground"
								>
									{link.label}
								</a>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	</div>
</footer>
