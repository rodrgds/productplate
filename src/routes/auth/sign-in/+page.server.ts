import type { PageServerLoad } from './$types.js';
import { api } from '#convex/_generated/api.js';
import { createConvexHttpClient } from '@mmailaender/convex-better-auth-svelte/sveltekit';
import { redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { sanitizeNextPath } from '#lib/auth-redirect.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (!locals.token) return { currentUser: null };

	const client = createConvexHttpClient({ token: locals.token });

	let currentUser = null;
	try {
		currentUser = await client.query(api.auth.getCurrentUser, {});
	} catch {
		return { currentUser: null };
	}

	if (currentUser) {
		const profile = await client.query(api.userProfiles.getCurrent, {});
		const nextPath = sanitizeNextPath(url.searchParams.get('next'), resolve('dashboard'));
		if (profile) {
			redirect(303, nextPath);
		}
		const onboardingPath = resolve('onboarding');
		redirect(
			303,
			nextPath !== resolve('dashboard')
				? `${onboardingPath}?next=${encodeURIComponent(nextPath)}`
				: onboardingPath
		);
	}

	return { currentUser };
};
