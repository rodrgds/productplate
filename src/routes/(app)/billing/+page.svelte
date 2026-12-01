<script lang="ts">
	import { APP_NAME } from '#lib/constants.js';
	import { api } from '#convex/_generated/api.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Check, CreditCard, TriangleAlert } from '@lucide/svelte';
	import { getErrorMessage } from '#lib/errors.ts';
	import { getEntitlementLabel } from '#lib/entitlements.ts';

	import { useConvexClient, useQuery } from 'convex-svelte';
	import type { PageData } from './$types';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { getBrowserTelemetry } from '#lib/telemetry-browser.ts';

	const { data }: { data: PageData } = $props();

	interface Product {
		id: string;
		name: string;
		items?: Array<{
			price?: number;
			interval?: string;
			feature_id?: string;
			included_usage?: number | 'inf';
		}>;
	}

	interface PlanItem {
		type?: string;
		price?: number;
		interval?: string;
		feature_id?: string;
		included_usage?: number | 'inf';
	}

	interface Plan {
		id: string;
		name: string;
		price: number;
		interval: string;
		features: string[];
		isCurrent: boolean;
	}

	interface CustomerProduct {
		id: string;
		name: string;
		status: string;
		items?: PlanItem[];
	}

	interface CustomerData {
		products?: CustomerProduct[];
	}

	const client = useConvexClient();
	const workspaceResponse = useQuery(api.organizations.getBillingOverview, {});
	let workspace = $derived(workspaceResponse.data);
	let pendingAction = $state<'checkout' | 'portal' | null>(null);
	let pendingProductId = $state<string | null>(null);
	let actionError = $state('');

	let products = $derived<Product[]>(data.products || []);
	// SAFETY: the server load always answers with { products, customerData } JSON.
	let customerData = $derived<CustomerData | null>(
		(data.customerData as CustomerData | null) ?? null
	);

	onMount(() => {
		if (page.url.searchParams.get('checkout') !== 'completed') return;
		getBrowserTelemetry().capture('checkout_completed', {
			path: page.url.pathname,
			plan: page.url.searchParams.get('plan') ?? undefined
		});
		window.history.replaceState({}, '', page.url.pathname);
	});

	function describeFeatures(items: PlanItem[] | undefined) {
		return (items ?? [])
			.filter((item) => item.feature_id && item.included_usage !== undefined)
			.map((item) => {
				const amount = item.included_usage === 'inf' ? 'Unlimited' : item.included_usage;
				const name = getEntitlementLabel(item.feature_id ?? '').toLowerCase();
				return `${amount} ${name}${item.interval ? ` per ${item.interval}` : ''}`;
			});
	}

	function formatPrice(plan: Plan) {
		return plan.price > 0 ? `$${plan.price}` : 'Free';
	}

	async function handleCheckout(productId: string) {
		if (pendingAction) return;

		pendingAction = 'checkout';
		pendingProductId = productId;
		actionError = '';
		try {
			getBrowserTelemetry().capture('checkout_started', {
				path: location.pathname,
				plan: productId
			});

			const result = await client.action(api.billing.checkout, { productId });
			if (!result.url) throw new Error('Checkout is unavailable right now.');
			window.location.href = result.url;
		} catch (cause) {
			console.error('Checkout error:', cause);
			actionError = getErrorMessage(cause, 'Unable to open checkout. Try again.');
		} finally {
			pendingProductId = null;
			pendingAction = null;
		}
	}

	async function handleManageSubscription() {
		if (pendingAction) return;

		pendingAction = 'portal';
		pendingProductId = null;
		actionError = '';
		try {
			const result = await client.action(api.billing.billingPortal, {});
			if (!result.url) throw new Error('The billing portal is unavailable right now.');
			window.location.href = result.url;
		} catch (cause) {
			console.error('Billing portal error:', cause);
			actionError = getErrorMessage(cause, 'Unable to open the billing portal. Try again.');
		} finally {
			pendingAction = null;
		}
	}

	let activeProductIds = $derived<Set<string>>(
		Array.isArray(customerData?.products)
			? new Set(
					customerData.products
						.filter((product) => product.status === 'active')
						.map((product) => product.id)
				)
			: new Set()
	);

	let currentPlan = $derived.by<Plan | null>(() => {
		if (!customerData?.products || activeProductIds.size === 0) return null;

		const activeCustomerProduct = customerData.products.find(
			(p) => p.status === 'active' && activeProductIds.has(p.id)
		);
		if (!activeCustomerProduct) return null;

		const priceItem = activeCustomerProduct.items?.find((item) => item.price);

		return {
			id: activeCustomerProduct.id,
			name: activeCustomerProduct.name,
			price: priceItem?.price ?? 0,
			interval: priceItem?.interval || 'month',
			features: describeFeatures(activeCustomerProduct.items),
			isCurrent: true
		};
	});

	let plans = $derived<Plan[]>(
		Array.isArray(products)
			? products.map((product) => {
					const priceItem = product.items?.find((item) => item.price);

					return {
						id: product.id,
						name: product.name,
						price: priceItem?.price ?? 0,
						interval: priceItem?.interval || 'month',
						features: describeFeatures(product.items),
						isCurrent: activeProductIds.has(product.id)
					};
				})
			: []
	);
</script>

<svelte:head>
	<title>Billing | {APP_NAME}</title>
</svelte:head>

<header
	class="flex h-16 shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
>
	<div class="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
		<Sidebar.Trigger class="-ml-1" />
		<Separator orientation="vertical" class="mx-2 data-[orientation=vertical]:h-4" />
		<h1 class="text-base font-medium">Billing</h1>
	</div>
</header>

<div class="flex flex-1 flex-col">
	<div class="flex-1 space-y-6 p-6 md:p-10">
		<p class="text-muted-foreground">Manage your subscription and billing information.</p>

		{#if actionError}
			<Alert.Root variant="destructive">
				<TriangleAlert />
				<Alert.Title>Billing action failed</Alert.Title>
				<Alert.Description>
					<p>{actionError}</p>

					<Button variant="outline" size="sm" onclick={() => (actionError = '')}>Dismiss</Button>
				</Alert.Description>
			</Alert.Root>
		{/if}
		{#if !workspaceResponse.isLoading && !workspace}
			<Card.Root>
				<Card.Header>
					<Card.Title>Billing access is restricted</Card.Title>
					<Card.Description>
						Only workspace owners and administrators can manage plans and payment details.
					</Card.Description>
				</Card.Header>
			</Card.Root>
		{/if}

		<div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
			<div class="space-y-4">
				<h3 class="text-lg font-semibold">Current plan</h3>
				{#if currentPlan}
					<Card.Root>
						<Card.Header>
							<Card.Title>{currentPlan.name}</Card.Title>
							<Card.Description>
								{#if currentPlan.price > 0}
									${currentPlan.price}/{currentPlan.interval} · Active subscription
								{:else}
									This plan has no charge.
								{/if}
							</Card.Description>
						</Card.Header>
						<Card.Content>
							<ul class="space-y-2">
								{#each currentPlan.features as feature, i (i)}
									<li class="flex items-center gap-2">
										<Check class="h-4 w-4 text-primary" />
										<span class="text-sm">{feature}</span>
									</li>
								{/each}
							</ul>
						</Card.Content>
						{#if currentPlan.price > 0}
							<Card.Footer>
								<Button
									variant="outline"
									onclick={handleManageSubscription}
									disabled={!workspace || Boolean(pendingAction)}
									aria-busy={pendingAction === 'portal'}
								>
									{pendingAction === 'portal' ? 'Opening portal...' : 'Manage subscription'}
								</Button>
							</Card.Footer>
						{/if}
					</Card.Root>
				{:else}
					<Card.Root>
						<Card.Header>
							<Card.Title>No active plan</Card.Title>
							<Card.Description>
								{plans.length > 0 ? 'Choose a plan below.' : 'No billing plan is connected yet.'}
							</Card.Description>
						</Card.Header>
					</Card.Root>
				{/if}
			</div>

			<Card.Root class="self-start">
				<Card.Header>
					<Card.Title>Workspace limits</Card.Title>
					<Card.Description>
						Stored in Convex for this workspace. They are separate from the Autumn plan and can
						differ from it.
					</Card.Description>
				</Card.Header>
				<Card.Content class="space-y-4">
					<div class="rounded-lg border p-3 text-sm">
						<p class="font-medium">Workspace limit set</p>
						<p class="text-muted-foreground capitalize">
							{workspace?.organization.planKey ?? 'No workspace yet'}
						</p>
					</div>
					<div class="grid gap-2">
						{#each workspace?.entitlements ?? [] as entitlement (entitlement._id)}
							<div class="flex items-center justify-between gap-3 text-sm">
								<span>{getEntitlementLabel(entitlement.key)}</span>
								<span class="text-muted-foreground">
									{#if !entitlement.enabled}
										Not included
									{:else if entitlement.limit}
										Up to {entitlement.limit}
									{:else}
										Included
									{/if}
								</span>
							</div>
						{/each}
					</div>
				</Card.Content>
			</Card.Root>
		</div>

		<div class="space-y-4">
			<h3 class="text-lg font-semibold">Available plans</h3>
			{#if plans.length === 0}
				<Empty.Root class="border">
					<Empty.Header>
						<Empty.Media variant="icon"><CreditCard /></Empty.Media>
						<Empty.Title>No plans to show</Empty.Title>
						<Empty.Description>
							Plans come from Autumn. Add products to your Autumn account and set the Autumn secret
							key to list them here. See docs/autumn.md for the steps.
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{/if}
			<div class="grid gap-6 md:grid-cols-2">
				{#each plans as plan (plan.id)}
					<Card.Root class="relative">
						{#if plan.isCurrent}
							<Badge class="absolute top-4 right-4">Current plan</Badge>
						{/if}
						<Card.Header>
							<Card.Title>{plan.name}</Card.Title>
							<Card.Description>
								<span class="text-3xl font-bold">{formatPrice(plan)}</span>
								{#if plan.price > 0}<span class="text-muted-foreground">/{plan.interval}</span>{/if}
							</Card.Description>
						</Card.Header>
						<Card.Content>
							<ul class="space-y-2">
								{#each plan.features as feature, i (i)}
									<li class="flex items-center gap-2">
										<Check class="h-4 w-4 text-primary" />
										<span class="text-sm">{feature}</span>
									</li>
								{/each}
							</ul>
						</Card.Content>
						<Card.Footer>
							{#if plan.isCurrent}
								<Button variant="outline" disabled class="w-full">Current plan</Button>
							{:else}
								<Button
									class="w-full"
									onclick={() => handleCheckout(plan.id)}
									disabled={!workspace || Boolean(pendingAction)}
									aria-busy={pendingAction === 'checkout' && pendingProductId === plan.id}
								>
									{pendingAction === 'checkout' && pendingProductId === plan.id
										? 'Opening checkout...'
										: plan.price === 0
											? 'Downgrade'
											: 'Upgrade'}
								</Button>
							{/if}
						</Card.Footer>
					</Card.Root>
				{/each}
			</div>
		</div>
	</div>
</div>
