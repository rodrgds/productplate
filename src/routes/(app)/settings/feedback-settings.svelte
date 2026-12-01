<script lang="ts">
	import { formFieldProxy, superForm } from 'sveltekit-superforms';
	import { zodClient } from 'sveltekit-superforms/adapters/zod4';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { feedbackFormSchema } from '#lib/forms/schemas.ts';
	import type { SuperValidated } from 'sveltekit-superforms';
	import type { FeedbackForm } from '#lib/forms/schemas.ts';

	interface Props {
		data: SuperValidated<FeedbackForm>;
	}

	let { data }: Props = $props();
	// The page owns this component, so the initial server form cannot change in place.
	// svelte-ignore state_referenced_locally
	const feedback = superForm(data, {
		validators: zodClient(feedbackFormSchema),
		resetForm: true
	});
	const { enhance, message, submitting } = feedback;
	const categories = [
		{ value: 'bug', label: 'Bug' },
		{ value: 'idea', label: 'Idea' },
		{ value: 'question', label: 'Question' },
		{ value: 'other', label: 'Other' }
	];
	const { value: category } = formFieldProxy(feedback, 'category');
	const { value: feedbackMessage, errors: messageErrors } = formFieldProxy(feedback, 'message');
</script>

<section class="max-w-2xl rounded-lg border p-5">
	{#if $message}
		<div role="status">
			<h3 class="text-lg font-semibold">Feedback sent</h3>
			<Button class="mt-5" variant="outline" onclick={() => ($message = undefined)}>
				Send more feedback
			</Button>
		</div>
	{:else}
		<h3 class="text-lg font-semibold">Send feedback</h3>
		<p class="mt-1 text-sm text-muted-foreground">Share a bug, idea, or question.</p>
		<form method="POST" action="?/feedback" use:enhance class="mt-5 space-y-4">
			<div class="space-y-2">
				<label for="feedback-category" class="text-sm font-medium">Category</label>
				<Select.Root type="single" name="category" bind:value={$category}>
					<Select.Trigger id="feedback-category" class="w-full">
						{categories.find((item) => item.value === $category)?.label ?? 'Choose a category'}
					</Select.Trigger>
					<Select.Content>
						{#each categories as item (item.value)}
							<Select.Item value={item.value} label={item.label} />
						{/each}
					</Select.Content>
				</Select.Root>
			</div>
			<div class="space-y-2">
				<label for="feedback-message" class="text-sm font-medium">Message</label>
				<textarea
					id="feedback-message"
					name="message"
					bind:value={$feedbackMessage}
					rows="5"
					maxlength="2000"
					required
					class="w-full rounded-md border bg-background p-3 text-sm"></textarea>
				{#if $messageErrors}<p class="text-sm text-destructive">{$messageErrors}</p>{/if}
			</div>
			<Button type="submit" disabled={$submitting}>
				{$submitting ? 'Sending...' : 'Send feedback'}
			</Button>
		</form>
	{/if}
</section>
