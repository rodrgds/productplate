<script lang="ts">
	import type { LucideIcon } from '@lucide/svelte';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { resolveAppPath } from '#lib/utils.js';
	import { page } from '$app/state';

	let {
		items,
		label
	}: { items: { title: string; url: string; icon?: LucideIcon }[]; label?: string } = $props();
	const sidebar = Sidebar.useSidebar();

	function closeMobileSidebar() {
		if (sidebar.isMobile) sidebar.setOpenMobile(false);
	}

	function isActive(url: string) {
		if (!url.startsWith('/')) return false;
		const href = resolveAppPath(url);
		return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	}
</script>

<Sidebar.Group>
	{#if label}<Sidebar.GroupLabel>{label}</Sidebar.GroupLabel>{/if}
	<Sidebar.GroupContent class="flex flex-col gap-2">
		<Sidebar.Menu>
			{#each items as item (item.title)}
				<Sidebar.MenuItem>
					<Sidebar.MenuButton tooltipContent={item.title} isActive={isActive(item.url)}>
						{#snippet child({ props })}
							{#if item.url && item.url.startsWith('/')}
								<a
									href={resolveAppPath(item.url)}
									{...props}
									onclick={closeMobileSidebar}
									aria-current={isActive(item.url) ? 'page' : undefined}
								>
									{#if item.icon}
										<item.icon />
									{/if}
									<span>{item.title}</span>
								</a>
							{:else if item.url && (item.url.startsWith('https://') || item.url.startsWith('mailto:') || item.url.startsWith('tel:'))}
								<a
									href={item.url}
									target="_blank"
									rel="noopener noreferrer"
									{...props}
									onclick={closeMobileSidebar}
								>
									{#if item.icon}
										<item.icon />
									{/if}
									<span>{item.title}</span>
								</a>
							{:else}
								<span {...props}>
									{#if item.icon}
										<item.icon />
									{/if}
									<span>{item.title}</span>
								</span>
							{/if}
						{/snippet}
					</Sidebar.MenuButton>
				</Sidebar.MenuItem>
			{/each}
		</Sidebar.Menu>
	</Sidebar.GroupContent>
</Sidebar.Group>
