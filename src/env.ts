import { defineEnvVars } from '@sveltejs/kit/env';

/** Blank `.env` entries mean "not configured", the same as a missing variable. */
function optional(value: string | undefined) {
	return value?.trim() || undefined;
}

function optionalUrl(value: string | undefined) {
	const url = optional(value);
	if (url && !URL.canParse(url)) throw new Error(`Expected an absolute URL, received "${url}".`);
	return url?.replace(/\/+$/, '');
}

function requiredUrl(value: string | undefined) {
	const url = optionalUrl(value);
	if (!url) throw new Error('Expected an absolute URL.');
	return url;
}

function flag(value: string | undefined) {
	return optional(value)?.toLowerCase() === 'true';
}

export const variables = defineEnvVars({
	PUBLIC_CONVEX_URL: {
		public: true,
		// Inlined at build time so each preview build points at its own Convex deployment.
		static: true,
		schema: requiredUrl,
		description: 'Convex deployment URL, for example https://happy-otter-123.convex.cloud.'
	},
	SITE_URL: {
		schema: optionalUrl,
		description: 'Canonical app origin. Falls back to the request origin when unset.'
	},
	SUPPORT_EMAIL: { schema: optional, description: 'Support address shown in the app.' },
	DEMO_ENABLED: {
		schema: (value) => optional(value)?.toLowerCase() !== 'false',
		description: 'Set to false to turn off the public disposable demo.'
	},
	DEMO_CREATION_SECRET: {
		schema: optional,
		description: 'Shared with Convex to rate-limit disposable demo accounts.'
	},
	WAITLIST_FINGERPRINT_SECRET: {
		schema: optional,
		description: 'Salts hashed waitlist client fingerprints.'
	},
	WAITLIST_EXPORT_SECRET: { schema: optional, description: 'Authorizes waitlist exports.' },
	RESEND_API_KEY: { schema: optional, description: 'Resend key for transactional email.' },
	SEQUENZY_API_KEY: {
		schema: optional,
		description: 'Optional Sequenzy key for transactional email.'
	},
	TRANSACTIONAL_EMAIL_FROM: {
		schema: optional,
		description: 'Sender for transactional email, for example "Acme <hi@acme.dev>".'
	},
	OPENROUTER_API_KEY: { schema: optional, description: 'Enables the AI assistant.' },
	CHAT_MODEL: { schema: optional, description: 'OpenRouter model id for the assistant.' },
	GIT_SHA: {
		static: true,
		schema: optional,
		description: 'Release identifier attached to error reports, inlined at build time.'
	},
	OBSERVABILITY_LOG_REQUESTS: {
		schema: flag,
		description: 'Set to true to log one line per request.'
	},
	PUBLIC_SENTRY_DSN: { public: true, schema: optional, description: 'Enables Sentry.' },
	PUBLIC_POSTHOG_KEY: { public: true, schema: optional, description: 'Enables PostHog.' },
	PUBLIC_POSTHOG_HOST: { public: true, schema: optionalUrl, description: 'PostHog API host.' }
});
