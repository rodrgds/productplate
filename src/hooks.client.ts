import { PUBLIC_SENTRY_DSN } from '$app/env/public';
import { handleErrorWithSentry, init } from '@sentry/sveltekit';
import { scrubSentryEvent, sentryDataCollection } from '#lib/sentry.ts';

init({
	dsn: PUBLIC_SENTRY_DSN,
	enabled: Boolean(PUBLIC_SENTRY_DSN),
	dataCollection: sentryDataCollection,
	beforeSend: (event) => scrubSentryEvent(event)
});

export const handleError = handleErrorWithSentry();
