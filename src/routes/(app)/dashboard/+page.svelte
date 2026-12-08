<script lang="ts">
	import { resolve } from '$app/paths';
	import { api } from '#convex/_generated/api.js';
	import { APP_NAME } from '#lib/constants.js';
	import { isDemoAccountEmail } from '#lib/demo-account.js';
	import AppPageHeader from '#lib/components/app-page-header.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Bot, Building2, ChevronRight, Settings } from '@lucide/svelte';
	import { useQuery } from 'convex-svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const currentUserResponse = useQuery(api.auth.getCurrentUser, {});
	const profileResponse = useQuery(api.userProfiles.getCurrent, {});
	const workspaceResponse = useQuery(api.organizations.getCurrent, {});

	let isLiveReady = $derived(Boolean(currentUserResponse.data));
	let user = $derived(currentUserResponse.data ?? data.currentUser);
	let profile = $derived(
		isLiveReady && profileResponse.data !== undefined ? profileResponse.data : data.profile
	);
	let workspace = $derived(
		isLiveReady && workspaceResponse.data !== undefined
			? workspaceResponse.data
			: data.currentWorkspace
	);
	let isDemo = $derived(isDemoAccountEmail(user.email));
	let displayName = $derived(profile?.displayName || user.name || 'there');

	const quickLinks = [
		{
			title: 'Workspace',
			description: 'Members, roles, and invites.',
			href: resolve('workspace'),
			icon: Building2
		},
		{
			title: 'Assistant',
			description: 'Streaming chat with tool calls.',
			href: resolve('assistant'),
			icon: Bot
		},
		{
			title: 'Settings',
			description: 'Profile, password, and email.',
			href: resolve('settings'),
			icon: Settings
		}
	] as const;
</script>

<svelte:head>
	<title>Dashboard | {APP_NAME}</title>
</svelte:head>

<AppPageHeader title="Dashboard" />

<div class="flex flex-1 flex-col bg-muted/20 p-4 lg:p-6">
	<div class="mx-auto flex w-full max-w-4xl flex-col gap-6">
		<section class="rounded-xl border bg-card p-6" aria-labelledby="welcome-heading">
			<div class="flex flex-wrap items-center gap-2">
				<h2 id="welcome-heading" class="text-2xl font-semibold tracking-tight sm:text-3xl">
					Welcome, {displayName}
				</h2>
				{#if isDemo}
					<Badge variant="secondary">Demo</Badge>
				{/if}
			</div>

			<p class="mt-2 text-sm text-muted-foreground">
				{#if workspace}
					{workspace.organization.name} ·
					<span class="capitalize">{workspace.membership.role}</span>
				{:else}
					No workspace yet.
				{/if}
			</p>

			{#if !workspace && !workspaceResponse.isLoading}
				<div class="mt-4">
					<Button href={resolve('workspace')} size="sm">Create workspace</Button>
				</div>
			{/if}
		</section>

		<nav aria-label="Quick links" class="grid gap-3 sm:grid-cols-3">
			{#each quickLinks as item (item.href)}
				<a
					href={item.href}
					class="group flex items-start justify-between gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<div class="min-w-0">
						<item.icon class="size-4 text-muted-foreground" />
						<p class="mt-3 text-sm font-medium">{item.title}</p>
						<p class="mt-1 text-sm text-muted-foreground">{item.description}</p>
					</div>
					<ChevronRight
						class="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
					/>
				</a>
			{/each}
		</nav>
	</div>
</div>
