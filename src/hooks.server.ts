import { GIT_SHA, OBSERVABILITY_LOG_REQUESTS } from '$app/env/private';
import { PUBLIC_SENTRY_DSN } from '$app/env/public';
import {
	handleErrorWithSentry,
	initCloudflareSentryHandle,
	sentryHandle,
	setTag
} from '@sentry/sveltekit';
import { sequence, type Handle, type HandleServerError } from '@sveltejs/kit/hooks';
import { resolveConvexToken } from '#lib/server/convex-token.ts';
import { scrubSentryEvent, sentryDataCollection } from '#lib/sentry.ts';

const cloudflareSentryHandle = initCloudflareSentryHandle({
	dsn: PUBLIC_SENTRY_DSN,
	enabled: Boolean(PUBLIC_SENTRY_DSN),
	release: GIT_SHA,
	dataCollection: sentryDataCollection,
	beforeSend: (event) => scrubSentryEvent(event, { gitSha: GIT_SHA })
});

const securityHeaders = {
	'x-content-type-options': 'nosniff',
	'x-frame-options': 'DENY',
	'referrer-policy': 'strict-origin-when-cross-origin',
	'permissions-policy': 'camera=(self), microphone=(self), geolocation=()'
} as const;

const appHandle: Handle = async ({ event, resolve }) => {
	const startedAt = Date.now();
	const requestId = event.request.headers.get('x-request-id') ?? crypto.randomUUID();
	event.locals.requestId = requestId;
	event.locals.token = await resolveConvexToken(event);
	setTag('request_id', requestId);
	if (GIT_SHA) setTag('git_sha', GIT_SHA);

	const resolved = await resolve(event);
	const response = new Response(resolved.body, resolved);

	response.headers.set('x-request-id', requestId);
	for (const [name, value] of Object.entries(securityHeaders)) response.headers.set(name, value);
	if (event.url.protocol === 'https:') {
		response.headers.set('strict-transport-security', 'max-age=31536000; includeSubDomains');
	}

	if (OBSERVABILITY_LOG_REQUESTS) {
		console.info('request.completed', {
			requestId,
			method: event.request.method,
			pathname: event.url.pathname,
			status: response.status,
			durationMs: Date.now() - startedAt
		});
	}

	return response;
};

export const handle = sequence(cloudflareSentryHandle, sentryHandle(), appHandle);

// Expected errors keep their message. Unknown errors get a generic one so internals never leak.
const appHandleError: HandleServerError = ({ kind, event }) => ({
	...(kind === 'unknown' && { message: 'The request could not be completed.' }),
	requestId: event.locals.requestId
});

export const handleError = handleErrorWithSentry(appHandleError);
