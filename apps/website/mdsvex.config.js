// @ts-nocheck
import { render_code } from './src/lib/markdown/highlighter.ts';

/**
 * Code blocks take focus so keyboard users can scroll them. Svelte warns
 * about that now that the highlighted `<pre>` is part of the template.
 *
 * @param {{ code: string, filename?: string }} warning
 */
export const warning_filter = ({ code, filename }) =>
	!(
		code === 'a11y_no_noninteractive_tabindex' &&
		filename?.endsWith('.md')
	);

/** @type {import('mdsvex').MdsvexOptions} */
export default {
	extensions: ['.md'],
	smart_punctuation: true,
	heading_ids: true,
	components: '#lib/markdown/components.ts',
	highlight: (code, { lang, meta, inline }) =>
		inline ? null : render_code(code, lang, meta),
	parse_plugins: [
		link_headings(),
		external_links(),
		double_asterisk_bold(),
	],
};

/** Wraps each heading's content in a link to its own id. */
function link_headings() {
	return {
		heading: {
			parse(node) {
				return () => {
					node.wrap_inner('link', { href: `#${node.attrs.id}` });
				};
			},
		},
	};
}

/** Opens absolute web links in a new tab. */
function external_links() {
	return {
		link: {
			parse(node) {
				return () => {
					if (!/^(https?:)?\/\//i.test(node.attrs.href)) return;
					node.attrs.target = '_blank';
					node.attrs.rel = 'noopener noreferrer';
				};
			},
		},
	};
}

/**
 * mdsvex reads `*text*` as bold, so `**text**` nests two bold nodes. The
 * copy keeps `**` for the other readers of these files, so render the inner
 * node as a plain span.
 */
function double_asterisk_bold() {
	return {
		strong_emphasis: {
			parse(node) {
				return () => {
					if (node.parent?.type !== 'strong_emphasis') return;
					node.type = 'html';
					node.attrs.tag = 'span';
				};
			},
		},
	};
}
