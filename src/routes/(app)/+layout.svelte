<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import AppSidebar from '#lib/components/app-sidebar.svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { api } from '#convex/_generated/api.js';
	import { isDemoAccountEmail } from '#lib/demo-account.js';
	import { useConvexClient, useQuery } from 'convex-svelte';

	interface Props {
		data: LayoutData;
		children: Snippet;
	}

	const { data, children }: Props = $props();

	const convexClient = useConvexClient();
	let demoProfileRequest: Promise<unknown> | null = null;

	const currentUserResponse = useQuery(api.auth.getCurrentUser, {});
	const profileResponse = useQuery(api.userProfiles.getCurrent, {});
	const currentWorkspaceResponse = useQuery(api.organizations.getCurrent, {});
	const workspacesResponse = useQuery(api.organizations.listCurrent, {});

	let isLiveReady = $derived(Boolean(currentUserResponse.data));
	let currentUser = $derived(currentUserResponse.data ?? data.currentUser);
	let profile = $derived(
		isLiveReady && profileResponse.data !== undefined ? profileResponse.data : data.profile
	);
	let currentWorkspace = $derived(
		isLiveReady && currentWorkspaceResponse.data !== undefined
			? currentWorkspaceResponse.data
			: data.currentWorkspace
	);
	let workspaces = $derived(
		isLiveReady && workspacesResponse.data !== undefined ? workspacesResponse.data : data.workspaces
	);
	let isOnboardingRoute = $derived(page.url.pathname === resolve('onboarding'));
	let isDemoAccount = $derived(isDemoAccountEmail(currentUser.email));
	let shouldEnsureDemoProfile = $derived(
		Boolean(currentUserResponse.data) &&
			!profile &&
			!profileResponse.isLoading &&
			isDemoAccountEmail(currentUserResponse.data?.email)
	);
	let shouldShowSidebar = $derived(!isOnboardingRoute && (Boolean(profile) || isDemoAccount));

	$effect(() => {
		if (!shouldEnsureDemoProfile) return;

		demoProfileRequest ??= convexClient
			.mutation(api.userProfiles.ensureDemoProfile, {})
			.then(() =>
				convexClient.mutation(api.organizations.ensureCurrent, {
					workspaceName: 'Demo Workspace'
				})
			)
			.catch((error) => {
				console.error('Failed to prepare demo profile:', error);
			});
	});
</script>

<svelte:head>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<Sidebar.Provider>
	{#if shouldShowSidebar}
		<AppSidebar {currentUser} {currentWorkspace} {workspaces} />
	{/if}
	<Sidebar.Inset class={['min-w-0', !shouldShowSidebar && 'w-full']}>
		{@render children()}
	</Sidebar.Inset>
</Sidebar.Provider>
