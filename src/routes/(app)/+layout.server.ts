import { createConvexHttpClient } from '@mmailaender/convex-better-auth-svelte/sveltekit';
import { redirect } from '@sveltejs/kit';
import { api } from '#convex/_generated/api.js';
import { resolve } from '$app/paths';
import { buildSignInRedirect, sanitizeNextPath } from '#lib/auth-redirect.ts';
import { isDemoAccountEmail } from '#lib/demo-account.js';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, url }) => {
	const signInPath = resolve('auth/sign-in');
	if (!locals.token) {
		redirect(303, buildSignInRedirect(url, signInPath));
	}

	const client = createConvexHttpClient({ token: locals.token });
	const currentUser = await client.query(api.auth.getCurrentUser, {});

	if (!currentUser) {
		redirect(303, buildSignInRedirect(url, signInPath));
	}

	const [profile, currentWorkspace, workspaces] = await Promise.all([
		client.query(api.userProfiles.getCurrent, {}),
		client.query(api.organizations.getCurrent, {}),
		client.query(api.organizations.listCurrent, {})
	]);

	const onboardingPath = resolve('onboarding');
	const onboardingUrl = new URL(onboardingPath, url);
	const isOnboardingRoute =
		url.pathname.replace(/\/$/, '') === onboardingUrl.pathname.replace(/\/$/, '');
	const isDemoAccount = isDemoAccountEmail(currentUser.email);

	if (!profile && !isDemoAccount && !isOnboardingRoute) {
		const target = sanitizeNextPath(`${url.pathname}${url.search}`, '');
		const destination =
			target && target !== '/dashboard'
				? `${onboardingPath}?next=${encodeURIComponent(target)}`
				: onboardingPath;
		redirect(303, destination);
	}

	if ((profile || isDemoAccount) && isOnboardingRoute) {
		redirect(303, sanitizeNextPath(url.searchParams.get('next'), resolve('dashboard')));
	}

	return {
		currentUser,
		profile,
		currentWorkspace,
		workspaces
	};
};
