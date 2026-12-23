<script lang="ts">
	import CodeBlock from '#lib/components/code-block.svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
		code?: string;
		lang?: string;
		meta?: string;
	}

	let { children, code = '', lang, meta }: Props = $props();

	const digits = $derived.by(() => {
		const start = Number(
			meta?.match(/line-numbers=(\d+)/i)?.[1] ?? 1,
		);
		const lines = code.replace(/\n$/, '').split('\n').length;
		return String(start + lines - 1).length;
	});
</script>

<CodeBlock {children} {digits} {meta} lang={lang || 'text'} />
