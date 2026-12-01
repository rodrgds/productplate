<script lang="ts">
	import { APP_NAME } from '#lib/constants.js';
	import { api } from '#convex/_generated/api.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { getErrorMessage } from '#lib/errors.ts';
	import { getEntitlementLabel } from '#lib/entitlements.ts';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { useConvexClient, useQuery } from 'convex-svelte';
	import { Bell, Building2, Check, Copy, MailPlus, ShieldCheck, Users } from '@lucide/svelte';
	import type { Doc, Id } from '#convex/_generated/dataModel.js';
	import { toast } from 'svelte-sonner';
	import { isDemoAccountEmail } from '#lib/demo-account.js';
	import { soundPreferences } from '#lib/sound-preferences.svelte.js';

	const convex = useConvexClient();
	const currentUserResponse = useQuery(api.auth.getCurrentUser, {});
	const workspaceResponse = useQuery(api.organizations.getCurrent, {});
	const administrationResponse = useQuery(api.organizations.getMemberAdministration, {});
	const billingResponse = useQuery(api.organizations.getBillingOverview, {});
	const notificationsResponse = useQuery(api.notifications.listCurrent, { limit: 10 });

	let clientCurrentUser = $derived(currentUserResponse.data);
	let isDemo = $derived(isDemoAccountEmail(clientCurrentUser?.email));
	let workspace = $derived(workspaceResponse.data);
	let administration = $derived(administrationResponse.data);
	let entitlements = $derived(billingResponse.data?.entitlements ?? []);
	let unreadNotifications = $derived(
		(notificationsResponse.data ?? []).filter(
			(notification: Doc<'notifications'>) => !notification.readAt
		)
	);
	type Role = 'admin' | 'member' | 'viewer';
	type Member = NonNullable<typeof administration>['members'][number];
	type Invite = NonNullable<typeof administration>['invites'][number];

	const ROLE_OPTIONS: { value: Role; label: string }[] = [
		{ value: 'admin', label: 'Admin' },
		{ value: 'member', label: 'Member' },
		{ value: 'viewer', label: 'Viewer' }
	];

	let inviteEmail = $state('');
	let inviteRole = $state<Role>('member');
	let roleDrafts = $state<Record<string, Role>>({});
	let errors = $state<Record<string, string>>({});
	let isBusy = $state(false);
	let copiedInviteId = $state('');
	let pendingRemoval = $state<Member | null>(null);
	let pendingRevocation = $state<Invite | null>(null);
	let removalOpen = $state(false);
	let revocationOpen = $state(false);

	// The stored member usage counter is not kept in step with the member list, so show the real count.
	let memberCount = $derived(administration?.members.length ?? 0);

	function memberName(member: Member) {
		return member.displayName ?? member.email;
	}

	function roleLabel(role: string) {
		return ROLE_OPTIONS.find((option) => option.value === role)?.label ?? 'Owner';
	}

	function formatUsage(key: string, usage: number, limit: number | undefined) {
		const used = key === 'members' ? memberCount : usage;
		return limit ? `${used} of ${limit} used` : `${used} used`;
	}

	function formatDate(value: number) {
		return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(value);
	}

	async function runAction<TResult>(
		key: string,
		action: () => Promise<TResult>,
		success: string,
		fallback: string
	) {
		isBusy = true;
		errors[key] = '';
		try {
			await action();
			toast.success(success);
			return true;
		} catch (cause) {
			errors[key] = getErrorMessage(cause, fallback);
			return false;
		} finally {
			isBusy = false;
		}
	}

	async function ensureWorkspace() {
		if (!clientCurrentUser) {
			errors.workspace = currentUserResponse.isLoading
				? 'Your session is still connecting. Try again in a moment.'
				: 'Sign in again before creating a workspace.';
			return;
		}
		await runAction(
			'workspace',
			() => convex.mutation(api.organizations.ensureCurrent, {}),
			'Workspace created.',
			'Could not create the workspace. Try again.'
		);
	}

	async function saveRole(member: Member) {
		const role = roleDrafts[member._id];
		if (!role) return;
		const saved = await runAction(
			`member:${member._id}`,
			() => convex.mutation(api.organizations.updateMemberRole, { memberId: member._id, role }),
			`${memberName(member)} is now ${roleLabel(role).toLowerCase()}.`,
			'Could not change the role. Try again.'
		);
		if (saved) delete roleDrafts[member._id];
	}

	function askToRemove(member: Member) {
		errors.removal = '';
		pendingRemoval = member;
		removalOpen = true;
	}

	async function confirmRemoval() {
		if (!pendingRemoval) return;
		const member = pendingRemoval;
		const removed = await runAction(
			'removal',
			() => convex.mutation(api.organizations.removeMember, { memberId: member._id }),
			`${memberName(member)} was removed.`,
			'Could not remove the member. Try again.'
		);
		if (removed) {
			removalOpen = false;
			pendingRemoval = null;
		}
	}

	function askToRevoke(invite: Invite) {
		errors.revocation = '';
		pendingRevocation = invite;
		revocationOpen = true;
	}

	async function confirmRevocation() {
		if (!pendingRevocation) return;
		const invite = pendingRevocation;
		const revoked = await runAction(
			'revocation',
			() => convex.mutation(api.organizations.revokeInvite, { inviteId: invite._id }),
			`Invite for ${invite.email} was revoked.`,
			'Could not revoke the invite. Try again.'
		);
		if (revoked) {
			revocationOpen = false;
			pendingRevocation = null;
		}
	}

	function inviteUrl(token: string) {
		const origin = globalThis.location?.origin ?? '';
		return `${origin}/invite/${token}`;
	}

	async function inviteMember() {
		if (!workspace || !administration) return;
		isBusy = true;
		errors.invite = '';
		try {
			const invite = await convex.mutation(api.organizations.inviteMember, {
				orgId: workspace.organization._id,
				email: inviteEmail,
				role: inviteRole
			});
			let deliveryStatus = 'Invite email sent.';
			try {
				const delivery = await convex.action(api.emails.sendWorkspaceInvite, {
					to: invite.email,
					organizationName: workspace.organization.name,
					inviteUrl: inviteUrl(invite.token)
				});
				if (delivery.status === 'preview') deliveryStatus = 'Copy the preview invite link.';
			} catch {
				deliveryStatus = 'Email delivery failed; copy the invite link.';
			}
			toast.success(`Invite created. ${deliveryStatus}`);
			soundPreferences.play('success');
			inviteEmail = '';
		} catch (cause) {
			errors.invite = getErrorMessage(cause, 'Could not create the invite. Try again.');
			soundPreferences.play('error');
		} finally {
			isBusy = false;
		}
	}

	async function copyInvite(inviteId: Id<'organizationInvites'>, token: string) {
		try {
			await navigator.clipboard.writeText(inviteUrl(token));
			copiedInviteId = inviteId;
			toast.success('Invite link copied.');
			soundPreferences.play('success');
			setTimeout(() => {
				if (copiedInviteId === inviteId) copiedInviteId = '';
			}, 1800);
		} catch {
			toast.error('Unable to copy the invite link.');
			soundPreferences.play('error');
		}
	}
</script>

<svelte:head><title>Workspace | {APP_NAME}</title></svelte:head>

<header class="flex h-16 shrink-0 items-center gap-2 border-b">
	<div class="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
		<Sidebar.Trigger class="-ml-1" />
		<Separator orientation="vertical" class="mx-2 data-[orientation=vertical]:h-4" />
		<h1 class="text-base font-medium">Workspace</h1>
		{#if administration}
			<Badge variant="secondary" class="ml-auto"
				>{administration.members.length}
				{administration.members.length === 1 ? 'member' : 'members'}</Badge
			>
		{/if}
	</div>
</header>

<div class="flex min-w-0 flex-1 flex-col gap-4 bg-muted/20 p-4 lg:p-6">
	{#if workspaceResponse.isLoading && !workspace}
		<Card.Root class="gap-0 py-0"
			><Card.Content class="p-6 text-sm text-muted-foreground">Loading workspace...</Card.Content
			></Card.Root
		>
	{:else if !workspace}
		<Card.Root class="max-w-xl gap-0 py-0">
			<Card.Header class="p-4 pb-3">
				<Card.Title class="flex items-center gap-2"
					><Building2 class="size-5 text-primary" />Create your workspace</Card.Title
				>
				<Card.Description>Create the workspace for this account.</Card.Description>
			</Card.Header>
			<Card.Content class="p-4 pt-0"
				><Button onclick={ensureWorkspace} disabled={isBusy || !clientCurrentUser}
					>{currentUserResponse.isLoading ? 'Preparing session...' : 'Create workspace'}</Button
				>{#if errors.workspace}<p class="mt-3 text-sm text-destructive" role="alert">
						{errors.workspace}
					</p>{/if}</Card.Content
			>
		</Card.Root>
	{:else}
		<div class="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
			<div class="grid min-w-0 auto-rows-max gap-4">
				<Card.Root class="min-w-0 gap-0 overflow-hidden py-0">
					<Card.Header class="border-b p-4">
						<Card.Title class="flex items-center gap-2 text-base"
							><Users class="size-4 text-primary" />Members</Card.Title
						>
						<Card.Description
							>{workspace.organization.name} role-based access control.</Card.Description
						>
					</Card.Header>
					<Card.Content class="p-0">
						{#if administration}
							<div class="divide-y">
								{#each administration.members as member (member._id)}
									{@const isOwner = member.role === 'owner'}
									{@const draft = roleDrafts[member._id]}
									<div
										class="grid min-w-0 gap-3 p-4 md:grid-cols-[minmax(0,1fr)_160px_auto] md:items-start"
									>
										<div class="min-w-0">
											<p class="font-medium">{memberName(member)}</p>
											<p class="text-sm break-all text-muted-foreground">{member.email}</p>
											{#if isOwner}
												<p
													id={`owner-note-${member._id}`}
													class="mt-1 text-sm text-muted-foreground"
												>
													The owner's role cannot change and the owner cannot be removed.
												</p>
											{/if}
										</div>
										<div>
											<Select.Root
												type="single"
												value={draft ?? member.role}
												disabled={isOwner || isBusy}
												onValueChange={(value) => {
													if (value === member.role) delete roleDrafts[member._id];
													else roleDrafts[member._id] = value as Role;
												}}
											>
												<Select.Trigger
													class="w-full"
													aria-label={`Role for ${memberName(member)}`}
													aria-describedby={isOwner ? `owner-note-${member._id}` : undefined}
												>
													{roleLabel(draft ?? member.role)}
												</Select.Trigger>
												<Select.Content>
													{#each ROLE_OPTIONS as option (option.value)}
														<Select.Item value={option.value} label={option.label} />
													{/each}
												</Select.Content>
											</Select.Root>
										</div>
										<div class="flex flex-wrap gap-2">
											{#if draft}
												<Button size="sm" disabled={isBusy} onclick={() => saveRole(member)}>
													Save role
												</Button>
											{/if}
											<Button
												variant="outline"
												size="sm"
												disabled={isOwner || isBusy}
												onclick={() => askToRemove(member)}>Remove</Button
											>
										</div>
										{#if errors[`member:${member._id}`]}
											<p class="text-sm text-destructive md:col-span-3" role="alert">
												{errors[`member:${member._id}`]}
											</p>
										{/if}
									</div>
								{/each}
							</div>
						{:else}
							<p class="p-4 text-sm text-muted-foreground">
								Your {workspace.membership.role} role does not include member administration.
							</p>
						{/if}
					</Card.Content>
				</Card.Root>

				{#if entitlements.length > 0}
					<Card.Root class="min-w-0 gap-0 overflow-hidden py-0">
						<Card.Header class="border-b p-4"
							><Card.Title class="flex items-center gap-2 text-base"
								><ShieldCheck class="size-4 text-primary" />Workspace limits</Card.Title
							><Card.Description
								>Stored in Convex for this workspace. Billing can update them.</Card.Description
							></Card.Header
						>
						<Card.Content class="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
							{#each entitlements as entitlement (entitlement._id)}
								<div class="rounded-lg border p-4">
									<div class="flex items-center justify-between gap-2">
										<p class="font-medium">{getEntitlementLabel(entitlement.key)}</p>
										<Badge variant={entitlement.enabled ? 'default' : 'secondary'}
											>{entitlement.enabled ? 'Included' : 'Not included'}</Badge
										>
									</div>
									<p class="mt-2 text-sm text-muted-foreground">
										{formatUsage(entitlement.key, entitlement.usage, entitlement.limit)}
									</p>
								</div>
							{/each}
						</Card.Content>
					</Card.Root>
				{/if}
			</div>

			<div class="grid min-w-0 auto-rows-max gap-4">
				{#if administration && !isDemo}
					<Card.Root class="gap-0 py-0">
						<Card.Header class="p-4 pb-3"
							><Card.Title class="flex items-center gap-2 text-base"
								><MailPlus class="size-4 text-primary" />Invite</Card.Title
							><Card.Description>Create a token-backed invite.</Card.Description></Card.Header
						>
						<Card.Content class="flex flex-col gap-3 p-4 pt-0">
							<label class="sr-only" for="invite-email">Teammate email</label>
							<Input
								id="invite-email"
								bind:value={inviteEmail}
								type="email"
								autocomplete="email"
								placeholder="teammate@example.com"
							/>
							<Select.Root type="single" bind:value={inviteRole}>
								<Select.Trigger class="w-full" aria-label="Teammate role">
									{roleLabel(inviteRole)}
								</Select.Trigger>
								<Select.Content>
									{#each ROLE_OPTIONS as option (option.value)}
										<Select.Item value={option.value} label={option.label} />
									{/each}
								</Select.Content>
							</Select.Root>
							<Button
								class="min-h-10 w-full"
								onclick={inviteMember}
								disabled={!inviteEmail || isBusy}>Create invite</Button
							>
							{#if errors.invite}
								<p class="text-sm text-destructive" role="alert">{errors.invite}</p>
							{/if}
						</Card.Content>
					</Card.Root>
					<Card.Root class="gap-0 py-0"
						><Card.Header class="border-b p-4"
							><Card.Title class="text-base">Pending invites</Card.Title></Card.Header
						><Card.Content class="p-0">
							{#each administration.invites as invite (invite._id)}
								<div
									class="flex min-w-0 flex-wrap items-center justify-between gap-3 border-b p-4 last:border-0"
								>
									<div class="min-w-0">
										<p class="text-sm font-medium break-all">{invite.email}</p>
										<p class="text-xs text-muted-foreground">
											{invite.role} · expires {formatDate(invite.expiresAt)}
										</p>
									</div>
									<div class="flex gap-2">
										<Button
											variant="outline"
											size="sm"
											onclick={() => copyInvite(invite._id, invite.token)}
											>{#if copiedInviteId === invite._id}<Check />Copied{:else}<Copy
												/>Copy{/if}</Button
										><Button variant="outline" size="sm" onclick={() => askToRevoke(invite)}
											>Revoke</Button
										>
									</div>
								</div>
							{:else}<p class="p-4 text-sm text-muted-foreground">No pending invites.</p>{/each}
						</Card.Content></Card.Root
					>
				{/if}

				<Card.Root class="gap-0 py-0"
					><Card.Header class="border-b p-4"
						><Card.Title class="flex items-center gap-2 text-base"
							><Bell class="size-4 text-primary" />Notifications</Card.Title
						></Card.Header
					><Card.Content class="flex flex-col gap-3 p-4">
						{#each unreadNotifications as notification (notification._id)}<div
								class="rounded-lg border p-3 text-sm"
							>
								<p class="font-medium">{notification.title}</p>
								<p class="mt-1 text-muted-foreground">{notification.body}</p>
							</div>{:else}<p class="text-sm text-muted-foreground">
								No unread notifications.
							</p>{/each}
						<Button
							variant="outline"
							class="w-full"
							disabled={unreadNotifications.length === 0 || isBusy}
							onclick={() =>
								runAction(
									'notifications',
									() => convex.mutation(api.notifications.markAllRead, {}),
									'Notifications marked as read.',
									'Could not mark notifications as read. Try again.'
								)}>Mark all read</Button
						>
						{#if errors.notifications}
							<p class="text-sm text-destructive" role="alert">{errors.notifications}</p>
						{/if}
					</Card.Content></Card.Root
				>
			</div>
		</div>
	{/if}
</div>

<AlertDialog.Root bind:open={removalOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title
				>Remove {pendingRemoval ? memberName(pendingRemoval) : 'this member'}?</AlertDialog.Title
			>
			<AlertDialog.Description>
				{pendingRemoval?.email ?? 'This person'} will lose access to {workspace?.organization
					.name ?? 'this workspace'} right away. They can rejoin only with a new invite.
			</AlertDialog.Description>
		</AlertDialog.Header>
		{#if errors.removal}
			<p class="text-sm text-destructive" role="alert">{errors.removal}</p>
		{/if}
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={isBusy}>Cancel</AlertDialog.Cancel>
			<Button variant="destructive" onclick={confirmRemoval} disabled={isBusy}>
				{isBusy ? 'Removing...' : 'Remove member'}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<AlertDialog.Root bind:open={revocationOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title
				>Revoke the invite for {pendingRevocation?.email ?? 'this email'}?</AlertDialog.Title
			>
			<AlertDialog.Description>
				The invite link stops working right away. Create a new invite to add this person later.
			</AlertDialog.Description>
		</AlertDialog.Header>
		{#if errors.revocation}
			<p class="text-sm text-destructive" role="alert">{errors.revocation}</p>
		{/if}
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={isBusy}>Cancel</AlertDialog.Cancel>
			<Button variant="destructive" onclick={confirmRevocation} disabled={isBusy}>
				{isBusy ? 'Revoking...' : 'Revoke invite'}
			</Button>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
