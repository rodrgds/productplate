import { error } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { api } from '#convex/_generated/api.js';
import { createConvexHttpClient } from '@mmailaender/convex-better-auth-svelte/sveltekit';

export const load: LayoutServerLoad = async ({ locals }) => {
	if (!locals.token) {
		error(401, 'Unauthorized');
	}

	const client = createConvexHttpClient({ token: locals.token });

	const user = await client.query(api.auth.getCurrentUser, {});
	if (!user) error(401, 'Unauthorized');
	if (user.role !== 'admin') error(403, 'Forbidden: Admin access required');

	return { user };
};
