<script lang="ts">
	import { APP_NAME } from '#lib/constants.js';
	import AppPageHeader from '#lib/components/app-page-header.svelte';
	import LazyAgentPanel from '#lib/components/ai/lazy-agent-panel.svelte';
</script>

<svelte:head>
	<title>Assistant | {APP_NAME}</title>
</svelte:head>

<AppPageHeader title="Assistant" />

<div class="flex flex-1 flex-col p-4 lg:p-6">
	<div class="mx-auto flex w-full max-w-4xl flex-1 flex-col">
		<LazyAgentPanel />
	</div>
</div>
