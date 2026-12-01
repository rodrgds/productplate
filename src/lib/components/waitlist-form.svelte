<script lang="ts">
	import { SvelteURLSearchParams } from 'svelte/reactivity';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { getBrowserTelemetry } from '#lib/telemetry-browser.ts';

	interface Props {
		submitLabel?: string;
	}

	let { submitLabel = 'Join waitlist' }: Props = $props();
	let status = $state<'idle' | 'submitting' | 'accepted' | 'error'>('idle');
	let message = $state('');

	async function submit(event: SubmitEvent & { currentTarget: EventTarget & HTMLFormElement }) {
		event.preventDefault();
		const form = event.currentTarget;
		const body = new SvelteURLSearchParams();
		for (const [key, value] of new FormData(form)) {
			// The waitlist form has no file inputs; skip any that appear.
			if (!(value instanceof File)) body.append(key, value);
		}
		status = 'submitting';
		message = '';
		try {
			const response = await fetch(form.action, {
				method: 'POST',
				body,
				headers: { accept: 'application/json' }
			});
			// SAFETY: the endpoint always answers with { accepted, error? } JSON.
			const result = (await response.json()) as { accepted: boolean; error?: string };
			if (!response.ok || !result.accepted) {
				status = 'error';
				message = result.error ?? 'Unable to join right now.';
				return;
			}

			status = 'accepted';
			message = 'You are on the list.';
			getBrowserTelemetry().capture('waitlist_subscribed', {
				path: location.pathname,
				source: 'landing'
			});
			form.reset();
		} catch {
			status = 'error';
			message = 'Unable to join right now. Try again in a moment.';
		}
	}
</script>

<form
	method="POST"
	action="/api/waitlist"
	onsubmit={submit}
	class="flex w-full max-w-xl flex-col items-stretch gap-3 sm:flex-row"
	aria-busy={status === 'submitting'}
>
	<label class="sr-only" for="waitlist-email">Email address</label>
	<Input
		id="waitlist-email"
		name="email"
		type="email"
		autocomplete="email"
		placeholder="you@example.com"
		required
		maxlength={320}
		aria-describedby={message ? 'waitlist-status' : undefined}
		class="h-11 w-full sm:flex-1"
	/>
	<input name="source" type="hidden" value="landing" />
	<div class="absolute -left-[10000px]" aria-hidden="true">
		<label for="waitlist-website">Website</label>
		<input id="waitlist-website" name="website" type="text" tabindex="-1" autocomplete="off" />
	</div>
	<Button type="submit" disabled={status === 'submitting'} class="h-11 w-full px-5 sm:w-auto">
		{status === 'submitting' ? 'Sending...' : submitLabel}
	</Button>
</form>
{#if message}
	<p
		id="waitlist-status"
		class="mt-3 text-sm {status === 'error' ? 'text-destructive' : 'text-muted-foreground'}"
		role="status"
		aria-live="polite"
	>
		{message}
	</p>
{/if}
