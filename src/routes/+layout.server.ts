import { SUPPORT_EMAIL } from '$app/env/private';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ locals }) => ({
	supportEmail: SUPPORT_EMAIL ?? null,
	requestId: locals.requestId ?? null,
	isAuthenticated: Boolean(locals.token)
});
