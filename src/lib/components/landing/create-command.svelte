<script lang="ts">
	import CheckIcon from '@lucide/svelte/icons/check';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import { cn } from '#lib/utils.js';

	interface Props {
		command: string;
		/** `inverse` sits on an ink band. */
		tone?: 'default' | 'inverse';
		class?: string;
		oncopy?: () => void;
	}

	let { command, tone = 'default', class: className, oncopy }: Props = $props();

	let status = $state<'idle' | 'copied' | 'blocked'>('idle');
	let commandElement = $state<HTMLElement>();
	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	const statusMessage = $derived(
		status === 'copied'
			? 'Command copied.'
			: status === 'blocked'
				? 'Clipboard blocked. The command is selected, so copy it with your keyboard.'
				: ''
	);

	function selectCommand() {
		if (!commandElement) return;
		const range = document.createRange();
		range.selectNodeContents(commandElement);
		const selection = window.getSelection();
		selection?.removeAllRanges();
		selection?.addRange(range);
	}

	async function copyCommand() {
		clearTimeout(resetTimer);
		try {
			await navigator.clipboard.writeText(command);
			status = 'copied';
			oncopy?.();
			resetTimer = setTimeout(() => (status = 'idle'), 2000);
		} catch {
			selectCommand();
			status = 'blocked';
		}
	}

	$effect(() => () => clearTimeout(resetTimer));
</script>

<div class={cn('flex min-w-0 flex-col', className)}>
	<div
		class={cn(
			'flex h-11 min-w-0 items-center gap-2 rounded-lg border pr-1.5 pl-3.5 sm:pl-4',
			tone === 'default'
				? 'bg-card text-foreground sm:border-transparent sm:bg-primary sm:text-primary-foreground'
				: 'border-background/25 text-background sm:border-transparent sm:bg-background sm:text-foreground'
		)}
	>
		<span aria-hidden="true" class="hidden font-mono text-sm opacity-60 sm:inline">$</span>
		<code
			bind:this={commandElement}
			class="min-w-0 flex-1 overflow-x-auto font-mono text-[0.8125rem] whitespace-nowrap select-all sm:text-sm"
			>{command}</code
		>
		<button
			type="button"
			onclick={copyCommand}
			class={cn(
				'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[0.8rem] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
				tone === 'default'
					? 'bg-secondary text-secondary-foreground hover:bg-muted sm:bg-primary-foreground/14 sm:text-primary-foreground sm:hover:bg-primary-foreground/24'
					: 'bg-background/12 text-background hover:bg-background/20 sm:bg-foreground/8 sm:text-foreground sm:hover:bg-foreground/14'
			)}
		>
			{#if status === 'copied'}
				<CheckIcon class="size-3.5" aria-hidden="true" />
				Copied
			{:else}
				<CopyIcon class="size-3.5" aria-hidden="true" />
				Copy<span class="sr-only"> create command</span>
			{/if}
		</button>
	</div>
	<p role="status" class={status === 'blocked' ? 'mt-2 max-w-sm text-sm' : 'sr-only'}>
		{statusMessage}
	</p>
</div>
