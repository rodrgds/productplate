<script lang="ts">
	import { resolve } from '$app/paths';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import {
		Settings,
		Users,
		CreditCard,
		LayoutDashboard,
		MessageSquareText,
		PenLine,
		GitBranch,
		Cuboid,
		MapPinned,
		Building2,
		Code2,
		MessageSquareWarning
	} from '@lucide/svelte';
	import NavMain from './nav-main.svelte';
	import NavUser from './nav-user.svelte';
	import TeamSwitcher from './team-switcher.svelte';
	import type { ComponentProps } from 'svelte';
	import { APP_NAME } from '#lib/constants.js';
	import AppLogo from '#lib/components/app-logo.svelte';
	import type { Doc } from '#convex/_generated/dataModel.js';
	import { isDemoAccountEmail } from '#lib/demo-account.js';
	import { getBrowserTelemetry } from '#lib/telemetry-browser.ts';

	interface SidebarUser {
		_id: string;
		name: string;
		email: string;
		image?: string | null;
		role?: string | null;
	}

	interface WorkspaceOptionSource {
		organization: Doc<'organizations'>;
	}

	interface Props extends ComponentProps<typeof Sidebar.Root> {
		currentUser: SidebarUser;
		currentWorkspace?: WorkspaceOptionSource | null;
		workspaces?: readonly WorkspaceOptionSource[];
	}

	let { currentUser, currentWorkspace = null, workspaces = [], ...restProps }: Props = $props();

	let identifiedUserId: string | undefined;
	$effect(() => {
		if (currentUser._id && currentUser._id !== identifiedUserId) {
			identifiedUserId = currentUser._id;
			getBrowserTelemetry().identify(currentUser._id);
		}
	});

	let workspaceOptions = $derived(
		workspaces.map((workspace) => ({
			id: workspace.organization._id,
			name: workspace.organization.name,
			plan: workspace.organization.planKey
		}))
	);

	let userData = $derived({
		name: currentUser.name || 'User',
		email: currentUser.email,
		avatar: currentUser.image ?? ''
	});

	let isAdmin = $derived(currentUser.role === 'admin');
	let isDemo = $derived(isDemoAccountEmail(currentUser.email));

	const workspaceNav = [
		{ title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
		{ title: 'Workspace', url: '/workspace', icon: Building2 },
		{ title: 'Billing', url: '/billing', icon: CreditCard },
		{ title: 'Developer', url: '/developer', icon: Code2 }
	] as const;

	const examplesNav = [
		{ title: 'Assistant', url: '/assistant', icon: MessageSquareText },
		{ title: 'Editor', url: '/editor', icon: PenLine },
		{ title: 'Flow', url: '/flow', icon: GitBranch },
		{ title: 'Map', url: '/map', icon: MapPinned },
		{ title: '3D scene', url: '/threlte', icon: Cuboid }
	] as const;

	const adminNav = [
		{ title: 'Users', url: '/admin/users', icon: Users },
		{ title: 'Organizations', url: '/admin/organizations', icon: Building2 },
		{ title: 'Feedback', url: '/admin/feedback', icon: MessageSquareWarning }
	] as const;

	const settingsNav = [{ title: 'Settings', url: '/settings', icon: Settings }] as const;

	let visibleWorkspaceNav = $derived(
		isDemo
			? workspaceNav.filter((item) => item.title !== 'Billing' && item.title !== 'Developer')
			: workspaceNav
	);
</script>

<Sidebar.Root collapsible="icon" {...restProps}>
	<Sidebar.Header>
		{#if workspaceOptions.length > 0}
			<TeamSwitcher teams={workspaceOptions} activeId={currentWorkspace?.organization._id} />
		{:else}
			<Sidebar.Menu>
				<Sidebar.MenuItem>
					<Sidebar.MenuButton class="data-[slot=sidebar-menu-button]:!p-1.5">
						{#snippet child({ props })}
							<a href={resolve('/')} {...props}>
								<AppLogo class="!size-5" />
								<span class="text-base font-semibold">{APP_NAME}</span>
							</a>
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		{/if}
	</Sidebar.Header>
	<Sidebar.Content>
		<NavMain label="Workspace" items={visibleWorkspaceNav} />
		<NavMain label="Examples" items={examplesNav} />
		{#if isAdmin}
			<NavMain label="Admin" items={adminNav} class="group-data-[collapsible=icon]:hidden" />
		{/if}
		<NavMain items={settingsNav} class="mt-auto" />
	</Sidebar.Content>
	<Sidebar.Footer>
		<NavUser user={userData} hideBilling={isDemo} />
	</Sidebar.Footer>
</Sidebar.Root>
