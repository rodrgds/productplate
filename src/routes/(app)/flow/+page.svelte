<script lang="ts">
	import { APP_NAME } from '#lib/constants.js';
	import { Background, BackgroundVariant, Controls, MiniMap, SvelteFlow } from '@xyflow/svelte';
	import '@xyflow/svelte/dist/style.css';
	import AppPageHeader from '#lib/components/app-page-header.svelte';
	import type { Edge, Node } from '@xyflow/svelte';
	import { mode } from 'mode-watcher';

	const nodes: Array<Node> = [
		{
			id: 'idea',
			position: { x: 0, y: 80 },
			data: { label: 'Idea' },
			type: 'input'
		},
		{
			id: 'prototype',
			position: { x: 260, y: 40 },
			data: { label: 'Prototype' }
		},
		{
			id: 'demo',
			position: { x: 520, y: 100 },
			data: { label: 'Demo' },
			type: 'output'
		}
	];

	const edges: Array<Edge> = [
		{ id: 'idea-prototype', source: 'idea', target: 'prototype', animated: true },
		{ id: 'prototype-demo', source: 'prototype', target: 'demo' }
	];
</script>

<svelte:head>
	<title>Flow | {APP_NAME}</title>
</svelte:head>

<AppPageHeader title="Flow" />

<div class="h-[calc(100vh-4rem)] bg-background">
	<SvelteFlow
		{nodes}
		{edges}
		fitView
		fitViewOptions={{ minZoom: 0.75 }}
		forceColorMode={mode.current}
	>
		<Controls />
		<MiniMap class="max-md:hidden" />
		<Background variant={BackgroundVariant.Dots} />
	</SvelteFlow>
</div>
