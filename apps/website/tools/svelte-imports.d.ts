// Vite+ doesn't run content mappers. Only its TypeScript pass needs
// this fallback; svelte-check resolves actual components instead.
declare module '*.svelte' {
	import type { Component } from 'svelte';
	const component: Component;
	export default component;
}
