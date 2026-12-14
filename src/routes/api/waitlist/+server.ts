import {
	WAITLIST_FINGERPRINT_SECRET,
	WAITLIST_EXPORT_SECRET,
	RESEND_API_KEY,
	SEQUENZY_API_KEY,
	TRANSACTIONAL_EMAIL_FROM
} from '$app/env/private';

import { z } from 'zod';
import { PUBLIC_CONVEX_URL } from '$app/env/public';
import { APP_NAME } from '#lib/constants.ts';
import {
	deliverProductEmail,
	renderProductEmail,
	resolveProductEmailProvider
} from '#lib/email/service.ts';
import { waitlistFormSchema } from '#lib/forms/schemas.ts';
import {
	createUnsubscribeToken,
	getWaitlistNetworkIdentifier,
	hashWaitlistFingerprint,
	WAITLIST_MAX_BODY_BYTES
} from '#lib/waitlist.ts';
import { api } from '#convex/_generated/api.js';
import { ConvexHttpClient } from 'convex/browser';
import type { RequestHandler } from '@sveltejs/kit';
import { superValidate } from 'sveltekit-superforms';
import { zod } from 'sveltekit-superforms/adapters/zod4';

const acceptedResponse = { accepted: true } as const;

// The honeypot field must look filled for the submission to be dropped as spam.
const honeypotSchema = z.object({ website: z.string() });

function parseFormBody(body: string) {
	const form = new URLSearchParams(body);
	return {
		email: form.get('email'),
		source: form.get('source') ?? undefined,
		utmSource: form.get('utmSource') ?? undefined,
		utmMedium: form.get('utmMedium') ?? undefined,
		utmCampaign: form.get('utmCampaign') ?? undefined,
		website: form.get('website') ?? ''
	};
}

export const POST: RequestHandler = async ({ request, url }) => {
	const declaredLength = Number(request.headers.get('content-length') ?? 0);
	if (declaredLength > WAITLIST_MAX_BODY_BYTES) {
		return Response.json({ accepted: false, error: 'Request body is too large.' }, { status: 413 });
	}
	const body = await request.text();
	if (new TextEncoder().encode(body).byteLength > WAITLIST_MAX_BODY_BYTES) {
		return Response.json({ accepted: false, error: 'Request body is too large.' }, { status: 413 });
	}

	let parsedBody: unknown;
	try {
		if (request.headers.get('content-type')?.includes('application/json')) {
			parsedBody = JSON.parse(body);
		} else {
			parsedBody = parseFormBody(body);
		}
	} catch {
		return Response.json(
			{ accepted: false, error: 'Use a valid JSON or form body.' },
			{ status: 400 }
		);
	}
	const honeypot = honeypotSchema.safeParse(parsedBody);
	if (honeypot.success && honeypot.data.website.trim()) {
		return Response.json(acceptedResponse, { status: 202 });
	}
	const parsedSubmission = waitlistFormSchema.safeParse(parsedBody);
	if (!parsedSubmission.success) {
		return Response.json(
			{ accepted: false, error: 'Check the form and try again.' },
			{ status: 400 }
		);
	}
	const submission = await superValidate(parsedSubmission.data, zod(waitlistFormSchema));
	if (!submission.valid) {
		return Response.json(
			{ accepted: false, error: 'Check the form and try again.' },
			{ status: 400 }
		);
	}

	const convexUrl = PUBLIC_CONVEX_URL;
	const fingerprintSecret = WAITLIST_FINGERPRINT_SECRET;
	const exportSecret = WAITLIST_EXPORT_SECRET;
	if (!convexUrl || !fingerprintSecret || !exportSecret) {
		return Response.json(
			{ accepted: false, error: 'Waitlist setup is incomplete.' },
			{ status: 503 }
		);
	}
	const fingerprint = await hashWaitlistFingerprint(
		getWaitlistNetworkIdentifier(request.headers),
		fingerprintSecret
	);
	const client = new ConvexHttpClient(convexUrl);
	try {
		const result = await client.mutation(api.waitlist.subscribe, {
			email: submission.data.email,
			fingerprint,
			source: submission.data.source,
			utmSource: submission.data.utmSource,
			utmMedium: submission.data.utmMedium,
			utmCampaign: submission.data.utmCampaign,
			now: Date.now()
		});
		const delivery = resolveProductEmailProvider({
			resendApiKey: RESEND_API_KEY,
			sequenzyApiKey: SEQUENZY_API_KEY
		});
		if (result.shouldSendEmail && delivery.apiKey) {
			try {
				const token = await createUnsubscribeToken(submission.data.email, exportSecret);
				const unsubscribeUrl = `${url.origin}/api/waitlist/unsubscribe?token=${encodeURIComponent(token)}`;
				await deliverProductEmail(
					{
						to: submission.data.email,
						subject: `You are on the ${APP_NAME} waitlist`,
						html: renderProductEmail({
							template: 'waitlist-confirmation',
							productName: APP_NAME,
							actionUrl: unsubscribeUrl
						})
					},
					{
						...delivery,
						from: TRANSACTIONAL_EMAIL_FROM ?? `${APP_NAME} <no-reply@example.com>`
					}
				);
			} catch (emailError) {
				console.error('waitlist.confirmation_email_failed', {
					error: emailError instanceof Error ? emailError.message : 'unknown'
				});
			}
		}
		return Response.json(acceptedResponse, { status: 202 });
	} catch (error) {
		if (error instanceof Error && error.message.includes('WAITLIST_RATE_LIMITED')) {
			return Response.json(
				{ accepted: false, error: 'Try again in a few minutes.' },
				{ status: 429 }
			);
		}
		console.error('waitlist.subscription_failed', {
			error: error instanceof Error ? error.message : 'unknown'
		});
		return Response.json({ accepted: false, error: 'Unable to join right now.' }, { status: 503 });
	}
};
