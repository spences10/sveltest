import { defineConfig, triggers } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'sveltest',
		compatibilityDate: '2026-12-01',
		triggers: [
			triggers.fetch({
				pattern: 'sveltest.dev/*',
				zone: 'sveltest.dev',
			}),
			triggers.fetch({
				pattern: 'www.sveltest.dev/*',
				zone: 'sveltest.dev',
			}),
		],
	},
});
