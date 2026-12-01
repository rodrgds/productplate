import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import { createHash } from 'node:crypto';
import { defineConfig } from 'vitest/config';
import { colorSchemeScript } from './src/lib/color-scheme.ts';

const sha256 = (source: string) =>
	`sha256-${createHash('sha256').update(source).digest('base64')}` as const;

// Svelte server-renders `onload`/`onerror="this.__e=event"` on media elements so events that fire
// before hydration are replayed. Allow exactly that handler and the color-scheme script.
const svelteEventReplayHash = sha256('this.__e=event');
const colorSchemeScriptHash = sha256(colorSchemeScript);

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
					'script-src': ['self', colorSchemeScriptHash, 'https://cool.rgo.pt'],
					'script-src-attr': ['unsafe-hashes', svelteEventReplayHash],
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
