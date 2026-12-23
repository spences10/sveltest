import {
	compile as compile_markdown,
	type CompileOptions,
} from 'mdsvex/compile';
import { compile } from 'svelte/compiler';
import { describe, expect, test } from 'vite-plus/test';
import mdsvex_config, {
	warning_filter,
} from '../../../mdsvex.config.js';
import {
	language_icon,
	language_label,
	render_code,
} from './highlighter.js';

// compile() takes these two in a different shape from the Vite plugin.
const {
	components: _components,
	highlight: _highlight,
	...shared_options
} = mdsvex_config;
const compile_options = shared_options as Partial<CompileOptions>;

describe('Twinkleplop highlighter', () => {
	test('highlights supported language aliases', () => {
		const output = render_code('const value = 42;', 'ts');

		expect(output).toContain('language-ts');
		expect(output).toContain('keyword');
		expect(output).toContain('class="ln">1<');
		expect(language_label('ts')).toBe('TypeScript');
		expect(language_icon('ts')).toMatch(/^M/);
	});

	test('highlights every language used by the docs', () => {
		for (const language of [
			'bash',
			'json',
			'svelte',
			'typescript',
			'yaml',
		]) {
			expect(render_code('a: "b"', language)).toContain(
				`language-${language}`,
			);
		}
	});

	test('falls back to escaped plain text for unknown languages', () => {
		const output = render_code(
			'<script>alert("no")</script>',
			'powershell',
		);

		expect(output).toContain('language-powershell');
		expect(output).toContain('&lt;script&gt;');
		expect(output).not.toContain('<script>');
		expect(language_label('powershell')).toBe('powershell');
	});

	test('supports line, word, number, and title metadata', () => {
		const output = render_code(
			'const total = 1;\nconst other = total;',
			'ts',
			'{2} /total/ :line-numbers=10 title="math.ts"',
		);

		expect(output).toContain('l highlight');
		expect(output).toContain('highlighted-word');
		expect(output).toContain('class="ln">10<');
		expect(output).toContain('twinkleplop-title">math.ts<');
	});
});

describe('mdsvex pipeline', () => {
	test('wraps highlighted markdown in the pre component', async () => {
		const source = [
			'# Example',
			'',
			'```svelte {1}',
			'<script>let { x } = $props();</script>',
			'{#if x}<p>{x}</p>{/if}',
			'```',
		].join('\n');
		const { code } = compile_markdown(source, {
			...compile_options,
			highlight: (code, { lang, meta }) =>
				render_code(code, lang, meta),
			components: [
				{ specifier: '#lib/markdown/components.ts', names: ['pre'] },
			],
			filename: 'example.md',
		});

		expect(code).toMatch(/import \{ pre as \w+ \}.*components\.ts/);
		expect(code).toContain('lang={"svelte"}');
		expect(code).toContain('l highlight');

		const { warnings } = compile(code, {
			filename: 'example.md',
			runes: true,
			warningFilter: warning_filter,
		});
		expect(warnings).toEqual([]);
	});
});

describe('mdsvex config', () => {
	const compile_body = (source: string) =>
		compile_markdown(source, {
			...compile_options,
			filename: 'example.md',
		}).code;

	test('gives headings an id and a link to it', () => {
		expect(compile_body('## Set Up')).toContain(
			'<h2 id="set-up"><a href="#set-up">Set Up</a></h2>',
		);
	});

	test('opens only absolute web links in a new tab', () => {
		expect(compile_body('[a](https://svelte.dev)')).toContain(
			'target="_blank" rel="noopener noreferrer"',
		);
		expect(compile_body('[a](/docs)')).not.toContain('target=');
	});

	test('does not nest bold elements for double asterisks', () => {
		expect(compile_body('**bold**')).toContain(
			'<strong><span>bold</span></strong>',
		);
	});
});
