<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import Code2Icon from '@lucide/svelte/icons/code-2';
	import LogInIcon from '@lucide/svelte/icons/log-in';
	import MenuIcon from '@lucide/svelte/icons/menu';
	import PaletteIcon from '@lucide/svelte/icons/palette';
	import PlayIcon from '@lucide/svelte/icons/play';
	import UserPlusIcon from '@lucide/svelte/icons/user-plus';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import AppLogo from '#lib/components/app-logo.svelte';
	import { clearSiteThemePreview, siteThemePreview } from '#lib/components/theme-runtime.svelte';
	import { Button } from '#lib/components/ui/button/index.ts';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { APP_NAME } from '#lib/constants.ts';

	interface Props {
		active?: 'theme-builder';
		isAuthenticated?: boolean;
	}

	const navItems = [
		{ key: 'product', label: 'Product', href: '/#product' },
		{ key: 'kickstart', label: 'Kickstart', href: '/#kickstart' },
		{ key: 'stack', label: 'Stack', href: '/#stack' },
		{ key: 'theme-builder', label: 'Theme Builder', href: '/theme-builder' },
		{ key: 'faq', label: 'FAQ', href: '/#faq' }
	] as const;

	const sourceUrl = 'https://github.com/rodrgds/productplate';
	const entryItems = [
		{ label: 'Sign in', href: '/auth/sign-in', icon: LogInIcon },
		{ label: 'Sign up', href: '/auth/sign-up', icon: UserPlusIcon },
		{ label: 'Open live demo', href: '/auth/demo', icon: PlayIcon }
	] as const;
	type EntryHref = (typeof entryItems)[number]['href'];

	let { active, isAuthenticated }: Props = $props();
	let signedIn = $derived(isAuthenticated ?? Boolean(page.data.isAuthenticated));
	let mobileNavOpen = $state(false);

	function closeMenus() {
		mobileNavOpen = false;
	}

	function navigateTo(href: EntryHref) {
		closeMenus();
		void goto(resolve(href));
	}
</script>

<header
	class="sticky top-0 z-[120] border-b bg-background/92 backdrop-blur supports-[backdrop-filter]:bg-background/78"
>
	<nav aria-label="Public navigation" class="mx-auto max-w-7xl px-5 sm:px-8">
		<div class="flex h-16 items-center justify-between gap-4">
			<a
				href={resolve('/')}
				aria-label="Product Plate home"
				class="flex min-h-11 items-center gap-3 font-semibold tracking-tight"
			>
				<AppLogo class="size-8 rounded-lg" />
				<span>{APP_NAME}</span>
			</a>

			<div class="hidden items-center gap-7 text-sm lg:flex">
				{#each navItems as item (item.key)}
					<a
						href={resolve(item.href)}
						aria-current={active === item.key ? 'page' : undefined}
						class="text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground"
					>
						{item.label}
					</a>
				{/each}
			</div>

			<div class="hidden items-center gap-2 sm:flex">
				<Button href={sourceUrl} variant="ghost" size="sm">
					<Code2Icon data-icon="inline-start" />
					View source
				</Button>
				{#if signedIn}
					<Button href={resolve('dashboard')} variant="default" size="sm">
						Go to app
						<ArrowRightIcon data-icon="inline-end" />
					</Button>
				{:else}
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Button {...props} variant="default" size="sm">
									Enter
									<ChevronDownIcon data-icon="inline-end" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content class="z-[140] w-48" align="end" sideOffset={8}>
							<DropdownMenu.Group>
								<DropdownMenu.Item onSelect={() => navigateTo('/auth/sign-in')}>
									<LogInIcon />
									Sign in
								</DropdownMenu.Item>
								<DropdownMenu.Item onSelect={() => navigateTo('/auth/sign-up')}>
									<UserPlusIcon />
									Sign up
								</DropdownMenu.Item>
							</DropdownMenu.Group>
							<DropdownMenu.Separator />
							<DropdownMenu.Group>
								<DropdownMenu.Item onSelect={() => navigateTo('/auth/demo')}>
									<PlayIcon />
									Open live demo
								</DropdownMenu.Item>
							</DropdownMenu.Group>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				{/if}
			</div>

			<Sheet.Root bind:open={mobileNavOpen}>
				<Sheet.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							size="icon"
							class="size-11 lg:hidden"
							aria-label="Open navigation"
						>
							<MenuIcon />
						</Button>
					{/snippet}
				</Sheet.Trigger>
				<Sheet.Content side="right" class="w-72 sm:w-80">
					<Sheet.Header>
						<Sheet.Title>{APP_NAME}</Sheet.Title>
						<Sheet.Description
							>Open the starter, tune the theme, or enter the demo.</Sheet.Description
						>
					</Sheet.Header>
					<div class="grid gap-1 px-4">
						{#each navItems as item (item.key)}
							<a
								href={resolve(item.href)}
								aria-current={active === item.key ? 'page' : undefined}
								class="flex min-h-11 items-center rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground"
								onclick={closeMenus}
							>
								{item.label}
							</a>
						{/each}
					</div>
					<div class="mt-5 grid gap-2 border-t px-4 pt-5">
						<Button href={sourceUrl} variant="outline" onclick={closeMenus}>
							<Code2Icon data-icon="inline-start" />
							View source
						</Button>
						{#if signedIn}
							<Button href={resolve('dashboard')} onclick={closeMenus}>
								Go to app
								<ArrowRightIcon data-icon="inline-end" />
							</Button>
						{:else}
							{#each entryItems as item (item.label)}
								<Button
									href={resolve(item.href)}
									variant={item.label === 'Open live demo' ? 'default' : 'secondary'}
									onclick={closeMenus}
								>
									<item.icon data-icon="inline-start" />
									{item.label}
								</Button>
							{/each}
						{/if}
					</div>
				</Sheet.Content>
			</Sheet.Root>
		</div>
	</nav>
	{#if siteThemePreview.code}
		<div class="border-t bg-muted/70">
			<div
				class="mx-auto flex h-9 max-w-7xl items-center justify-between gap-3 px-5 text-sm sm:px-8"
			>
				<p class="flex min-w-0 items-center gap-2 text-muted-foreground">
					<PaletteIcon class="size-4 shrink-0" aria-hidden="true" />
					<span class="truncate">Previewing theme</span>
					<code class="font-mono text-xs text-foreground">{siteThemePreview.code}</code>
				</p>
				<div class="flex shrink-0 items-center">
					{#if active !== 'theme-builder'}
						<a
							href={`${resolve('theme-builder')}?preset=${siteThemePreview.code}`}
							class="flex h-9 items-center px-2.5 font-medium text-foreground underline-offset-4 hover:underline"
						>
							Edit
						</a>
					{/if}
					<button
						type="button"
						class="flex h-9 items-center px-2.5 font-medium text-foreground underline-offset-4 hover:underline"
						onclick={clearSiteThemePreview}
					>
						Reset<span class="sr-only"> site theme</span>
					</button>
				</div>
			</div>
		</div>
	{/if}
</header>
