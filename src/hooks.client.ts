import { PUBLIC_SENTRY_DSN } from '$app/env/public';
import { handleErrorWithSentry, init } from '@sentry/sveltekit';
import { scrubSentryEvent } from '#lib/sentry.ts';

init({
	dsn: PUBLIC_SENTRY_DSN,
	enabled: Boolean(PUBLIC_SENTRY_DSN),
	sendDefaultPii: false,
	beforeSend: (event) => scrubSentryEvent(event)
});

export const handleError = handleErrorWithSentry();
