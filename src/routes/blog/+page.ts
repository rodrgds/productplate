import { getPublishedBlogPosts } from '#lib/content/blog.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = () => ({ posts: getPublishedBlogPosts() });
