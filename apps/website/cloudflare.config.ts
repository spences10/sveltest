import { defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: 'sveltest',
		compatibilityDate: '2026-12-01',
	},
});
