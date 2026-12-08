<script lang="ts">
	import {
		CreditCard,
		EllipsisVertical,
		LogOut,
		CircleUser,
		Sun,
		Moon,
		Monitor,
		Volume2
	} from '@lucide/svelte';

	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { authClient } from '#lib/auth-client.js';
	import { goto } from '$app/navigation';
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import type { ResolvedPathname } from '$app/types';
	import { setMode, resetMode } from 'mode-watcher';
	import { soundPreferences } from '#lib/sound-preferences.svelte.js';
	import { getBrowserTelemetry } from '#lib/telemetry-browser.ts';

	let {
		user,
		hideBilling = false
	}: { user: { name: string; email: string; avatar: string }; hideBilling?: boolean } = $props();

	const sidebar = Sidebar.useSidebar();

	// Get user initials from name
	const initials = $derived.by(() => {
		const nameParts = user.name?.split(' ') || [];
		if (nameParts.length >= 2) {
			return `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase();
		}
		return (user.name?.[0] || 'U').toUpperCase();
	});

	async function handleSignOut() {
		try {
			sidebar.setOpenMobile(false);
			await authClient.signOut();
			getBrowserTelemetry().reset();
			if (browser) window.location.assign(resolve('auth/sign-in'));
			else await goto(resolve('auth/sign-in'));
		} catch (e) {
			console.error('Failed to sign out', e);
		}
	}

	function navigateTo(path: ResolvedPathname) {
		sidebar.setOpenMobile(false);
		return goto(path);
	}
</script>

<Sidebar.Menu>
	<Sidebar.MenuItem>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Sidebar.MenuButton
						{...props}
						size="lg"
						class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
					>
						<Avatar.Root class="size-8 rounded-lg">
							{#if user.avatar}<Avatar.Image src={user.avatar} alt={user.name} />{/if}
							<Avatar.Fallback class="rounded-lg">{initials}</Avatar.Fallback>
						</Avatar.Root>
						<div class="grid flex-1 text-left text-sm leading-tight">
							<span class="truncate font-medium">{user.name}</span>
							<span class="truncate text-xs text-muted-foreground">
								{user.email}
							</span>
						</div>
						<EllipsisVertical class="ml-auto size-4" />
					</Sidebar.MenuButton>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content
				class="w-(--bits-dropdown-menu-anchor-width) min-w-56 rounded-lg"
				portalProps={sidebar.isMobile ? { to: '[data-mobile="true"]' } : undefined}
				side={sidebar.isMobile ? 'top' : 'right'}
				align="end"
				sideOffset={4}
			>
				<DropdownMenu.Label class="p-0 font-normal">
					<div class="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
						<Avatar.Root class="size-8 rounded-lg">
							{#if user.avatar}<Avatar.Image src={user.avatar} alt={user.name} />{/if}
							<Avatar.Fallback class="rounded-lg">{initials}</Avatar.Fallback>
						</Avatar.Root>
						<div class="grid flex-1 text-left text-sm leading-tight">
							<span class="truncate font-medium">{user.name}</span>
							<span class="truncate text-xs text-muted-foreground">
								{user.email}
							</span>
						</div>
					</div>
				</DropdownMenu.Label>
				<DropdownMenu.Separator />
				<DropdownMenu.Group>
					<DropdownMenu.Item onSelect={() => navigateTo(resolve('settings'))}>
						<CircleUser />
						Account
					</DropdownMenu.Item>
					{#if !hideBilling}
						<DropdownMenu.Item onSelect={() => navigateTo(resolve('billing'))}>
							<CreditCard />
							Billing
						</DropdownMenu.Item>
					{/if}
				</DropdownMenu.Group>
				<DropdownMenu.Separator />
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger>
						<Sun class="mr-2 h-4 w-4" />
						<span>Theme</span>
					</DropdownMenu.SubTrigger>
					<DropdownMenu.SubContent>
						<DropdownMenu.Item onclick={() => setMode('light')}>
							<Sun class="mr-2 h-4 w-4" />
							Light
						</DropdownMenu.Item>
						<DropdownMenu.Item onclick={() => setMode('dark')}>
							<Moon class="mr-2 h-4 w-4" />
							Dark
						</DropdownMenu.Item>
						<DropdownMenu.Item onclick={() => resetMode()}>
							<Monitor class="mr-2 h-4 w-4" />
							System
						</DropdownMenu.Item>
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
				<DropdownMenu.CheckboxItem
					checked={soundPreferences.enabled}
					onCheckedChange={(enabled) => soundPreferences.setPreference(enabled === true)}
				>
					<Volume2 />
					Sound effects
				</DropdownMenu.CheckboxItem>
				<DropdownMenu.Separator />
				<DropdownMenu.Item onclick={handleSignOut}>
					<LogOut />
					Log out
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</Sidebar.MenuItem>
</Sidebar.Menu>
