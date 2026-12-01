import { getToken } from '@mmailaender/convex-better-auth-svelte/sveltekit';
import type { RequestEvent } from '@sveltejs/kit';
import { getSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';

const jwtPayloadSchema = z.object({ exp: z.number() });
const tokenResponseSchema = z.object({ token: z.string() });

/** Treat a JWT as expired a minute early so it cannot lapse mid-request. */
const expiryMarginSeconds = 60;

export function isUsableJwt(token: string | undefined, nowMs = Date.now()): token is string {
	const payload = token?.split('.')[1];
	if (!payload) return false;
	try {
		const claims = jwtPayloadSchema.parse(
			JSON.parse(atob(payload.replaceAll('-', '+').replaceAll('_', '/')))
		);
		return claims.exp - expiryMarginSeconds > nowMs / 1000;
	} catch {
		return false;
	}
}

/**
 * Returns the Convex JWT for this request. Better Auth only issues the JWT cookie through
 * `/api/auth/convex/token`, so the first request after sign-up or an OAuth callback, and any
 * request after the JWT expires, exchanges the session for a fresh token here.
 * The token endpoint's `set-cookie` reaches the browser through SvelteKit's internal fetch.
 */
export async function resolveConvexToken(event: RequestEvent) {
	const token = getToken(event.cookies);
	if (isUsableJwt(token)) return token;

	// Auth endpoints issue tokens themselves, and exchanging there would recurse.
	if (event.url.pathname.startsWith('/api/auth/') || !getSessionCookie(event.request)) {
		return undefined;
	}

	const response = await event.fetch('/api/auth/convex/token');
	if (!response.ok) return undefined;
	return tokenResponseSchema.safeParse(await response.json()).data?.token;
}
