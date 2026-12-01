import { PUBLIC_CONVEX_URL } from '$app/env/public';
import { initConvex } from 'convex-svelte/sveltekit';

// One Convex client for the app. Server-side auth and SSR helpers resolve the URL from it.
initConvex(PUBLIC_CONVEX_URL);
