import { APP_URL } from '#lib/constants.ts';
import { getPublishedBlogPosts } from '#lib/content/blog.ts';
import { SITEMAP_EXCLUDED_ROUTE_PATTERNS } from '#lib/content/sitemap.ts';
import { response } from 'super-sitemap/sveltekit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () =>
	await response({
		origin: APP_URL,
		excludeRoutePatterns: SITEMAP_EXCLUDED_ROUTE_PATTERNS,
		paramValues: {
			'/blog/[slug]': getPublishedBlogPosts().map((post) => ({
				values: [post.slug],
				lastmod: post.updated ?? post.published
			}))
		},
		sort: 'alpha'
	});
