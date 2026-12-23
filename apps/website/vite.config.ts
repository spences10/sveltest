import adapter from '@sveltejs/adapter-cloudflare';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { mdsvex } from 'mdsvex';
import mdsvex_config, { warning_filter } from './mdsvex.config.js';

// Vitest's browser mocker can transform SvelteKit SSR imports before its
// runner global is initialized. Provide a non-overwriting fallback until
// https://github.com/vitest-dev/vitest/issues/10319 is resolved.
const vitest_browser_runner = globalThis as typeof globalThis & {
	__vitest_browser_runner__?: {
		wrapDynamicImport: <T>(factory: () => Promise<T>) => Promise<T>;
	};
};

vitest_browser_runner.__vitest_browser_runner__ ??= {
	wrapDynamicImport: (factory) => factory(),
};

import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { coverageConfigDefaults, defineConfig } from 'vite-plus';
import { playwright } from 'vite-plus/test/browser-playwright';

export default defineConfig({
	plugins: [
		mdsvex(mdsvex_config),
		sveltekit({
			preprocess: [vitePreprocess()],
			compilerOptions: {
				experimental: { async: true },
				warningFilter: warning_filter,
			},
			extensions: ['.svelte', '.md'],
			adapter: adapter(),
			experimental: { remoteFunctions: true },
		}),
		tailwindcss(),
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				// Client-side tests (Svelte components)
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						// Avoid scaling headless click targets inside the runner UI.
						ui: false,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }],
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
					exclude: ['src/lib/server/**'],
				},
			},
			{
				// Optional extension to the CLI scaffold: isolated SSR coverage
				extends: './vite.config.ts',
				test: {
					name: 'ssr',
					environment: 'node',
					include: ['src/**/*.ssr.{test,spec}.{js,ts}'],
				},
			},
			{
				// Server-side tests (Node.js utilities)
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: [
						'src/**/*.svelte.{test,spec}.{js,ts}',
						'src/**/*.ssr.{test,spec}.{js,ts}',
					],
				},
			},
		],
		coverage: {
			reporter: ['text-summary', 'html'],
			provider: 'v8',
			include: ['src/**/*.{js,ts,svelte}'],
			exclude: [
				...coverageConfigDefaults.exclude,
				'**/*.e2e.{js,ts}',
				'**/+page.svelte',
				'**/+layout.svelte',
				'**/+error.svelte',
			],
			thresholds: {
				statements: 50,
				branches: 50,
				functions: 50,
				lines: 50,
			},
		},
	},
});
