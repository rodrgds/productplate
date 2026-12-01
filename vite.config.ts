import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		mdsvex({ extensions: ['.svx'] }),
		tailwindcss(),
		sveltekit({
			adapter: adapter(),
			extensions: ['.svelte', '.svx'],
			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self', 'https://cool.rgo.pt'],
					'script-src-attr': ['none'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:', 'https:'],
					'font-src': ['self', 'data:'],
					'connect-src': ['self', 'https:', 'wss:'],
					'worker-src': ['self', 'blob:'],
					'media-src': ['self', 'blob:'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			},
			prerender: { handleMissingId: 'ignore' }
		})
	],
	test: {
		environment: 'node',
		testTimeout: 10_000,
		include: ['src/**/*.{test,spec}.{ts,svelte.ts}']
	}
});
