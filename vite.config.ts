import adapter from '@sveltejs/adapter-cloudflare';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { colorSchemeScript } from './src/lib/color-scheme.ts';

const sha256 = (source: string) =>
	`sha256-${createHash('sha256').update(source).digest('base64')}` as const;

// Svelte server-renders `onload`/`onerror="this.__e=event"` on media elements so events that fire
// before hydration are replayed. Allow exactly that handler and the color-scheme script.
const svelteEventReplayHash = sha256('this.__e=event');
const colorSchemeScriptHash = sha256(colorSchemeScript);

// Only browsers load MapLibre's worker. In the server build the file would land in the Worker
// bundle, where Wrangler treats every .mjs file as a module and fails on its missing source map.
const maplibreWorkerClientOnly: Plugin = {
	name: 'product-plate:maplibre-worker-client-only',
	enforce: 'pre',
	applyToEnvironment: (environment) => environment.config.consumer === 'server',
	resolveId: (id) =>
		id.startsWith('maplibre-gl/dist/maplibre-gl-worker.mjs') ? '\0maplibre-worker-url' : undefined,
	load: (id) => (id === '\0maplibre-worker-url' ? 'export default "";' : undefined)
};

export default defineConfig({
	plugins: [
		maplibreWorkerClientOnly,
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
