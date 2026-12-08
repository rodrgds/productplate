<script lang="ts">
	import { APP_NAME } from '#lib/constants.js';
	import { api } from '#convex/_generated/api.js';
	import { useQuery } from 'convex-svelte';
	import AppPageHeader from '#lib/components/app-page-header.svelte';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import AccountSettings from './account-settings.svelte';
	import PasswordSettings from './password-settings.svelte';
	import EmailSettings from './email-settings.svelte';
	import FeedbackSettings from './feedback-settings.svelte';
	import type { PageData } from './$types';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';

	let { data }: { data: PageData } = $props();

	const currentUserResponse = useQuery(api.auth.getCurrentUser, {});
	const profileResponse = useQuery(api.userProfiles.getCurrent, {});
	let isLiveReady = $derived(Boolean(currentUserResponse.data));
	let user = $derived(currentUserResponse.data ?? data.currentUser);
	let profile = $derived(
		isLiveReady && profileResponse.data !== undefined ? profileResponse.data : data.profile
	);

	const TABS = ['account', 'password', 'email', 'feedback'] as const;
	let activeTab = $derived(
		TABS.find((tab) => tab === page.url.searchParams.get('tab')) ?? 'account'
	);

	function selectTab(tab: string) {
		const query = tab === 'account' ? '' : `?tab=${tab}`;
		goto(`${resolve('settings')}${query}`, { replace: true, reset: false });
	}
</script>

<svelte:head>
	<title>Settings | {APP_NAME}</title>
</svelte:head>

<AppPageHeader title="Settings" />

<div class="flex flex-1 flex-col">
	<div class="flex-1 space-y-6 p-6 md:p-10">
		<Tabs.Root value={activeTab} onValueChange={selectTab} class="space-y-6">
			<Tabs.List>
				<Tabs.Trigger value="account">Account</Tabs.Trigger>
				<Tabs.Trigger value="password">Password</Tabs.Trigger>
				<Tabs.Trigger value="email">Email</Tabs.Trigger>
				<Tabs.Trigger value="feedback">Feedback</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="account" class="space-y-6">
				<AccountSettings {user} profile={profile ?? null} />
			</Tabs.Content>

			<Tabs.Content value="password" class="space-y-6">
				<PasswordSettings />
			</Tabs.Content>

			<Tabs.Content value="email" class="space-y-6">
				<EmailSettings {user} />
			</Tabs.Content>

			<Tabs.Content value="feedback" class="space-y-6">
				<FeedbackSettings data={data.feedbackForm} />
			</Tabs.Content>
		</Tabs.Root>
	</div>
</div>
