<script lang="ts">
	import { X } from '#lib/icons/index.js';
	import { untrack } from 'svelte';

	interface Props {
		is_open?: boolean;
		title?: string;
		size?: 'sm' | 'md' | 'lg' | 'xl';
		close_on_backdrop_click?: boolean;
		close_on_escape?: boolean;
		show_close_button?: boolean;
		content_text?: string;
		onclose?: () => void;
		onopen?: () => void;
		onbackdrop_click?: (event: MouseEvent) => void;
		onescape_key?: (event: KeyboardEvent) => void;
	}

	let {
		is_open = false,
		title = '',
		size = 'md',
		close_on_backdrop_click = true,
		close_on_escape = true,
		show_close_button = true,
		content_text = '',
		onclose,
		onopen,
		onbackdrop_click,
		onescape_key,
		...rest_props
	}: Props = $props();

	const title_id = $props.id();

	function open_dialog(dialog: HTMLDialogElement) {
		const previous_focus = document.activeElement;
		const previous_overflow = document.body.style.overflow;
		dialog.showModal();
		dialog.focus();
		document.body.style.overflow = 'hidden';
		untrack(() => onopen?.());

		return () => {
			dialog.close();
			document.body.style.overflow = previous_overflow;
			if (previous_focus instanceof HTMLElement)
				previous_focus.focus();
		};
	}

	function handle_keydown(
		event: KeyboardEvent & { currentTarget: HTMLDialogElement },
	) {
		if (event.key === 'Tab') {
			// This text-only dialog has at most one control, in either direction.
			event.preventDefault();
			const dialog = event.currentTarget;
			(dialog.querySelector('button') ?? dialog).focus();
		} else if (event.key === 'Escape') {
			// The parent controls is_open, not the browser's default dismissal.
			event.preventDefault();
			if (close_on_escape) {
				onclose?.();
				onescape_key?.(event);
			}
		}
	}

	function handle_backdrop_click(event: MouseEvent) {
		if (
			event.target === event.currentTarget &&
			close_on_backdrop_click
		) {
			onclose?.();
			onbackdrop_click?.(event);
		}
	}

	const size_classes = {
		sm: 'sm:max-w-sm',
		md: 'sm:max-w-lg',
		lg: 'sm:max-w-2xl',
		xl: 'sm:max-w-4xl',
	};
</script>

{#if is_open}
	<dialog
		{@attach open_dialog}
		class="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto border-0 bg-transparent p-0 backdrop:bg-transparent"
		aria-modal="true"
		aria-labelledby={title ? title_id : undefined}
		aria-label={title ? undefined : 'Modal'}
		onkeydown={handle_keydown}
		oncancel={(event) => {
			event.preventDefault();
			if (close_on_escape) onclose?.();
		}}
		{...rest_props}
	>
		<div
			class="fixed inset-0 z-50 bg-gray-500 opacity-75"
			data-testid="modal-backdrop"
		></div>
		<div
			class="relative z-50 flex min-h-full items-end justify-center p-4 sm:items-center sm:p-0"
			data-testid="modal-container"
			onclick={handle_backdrop_click}
			role="presentation"
		>
			<div
				class={[
					'relative min-h-14 w-full overflow-hidden rounded-lg bg-white pb-5 text-left shadow-xl sm:my-8',
					size_classes[size],
				]}
				data-testid="modal"
			>
				{#if show_close_button}
					<button
						type="button"
						class="absolute top-2 right-2 cursor-pointer p-2 text-gray-600 hover:text-gray-900"
						onclick={() => onclose?.()}
						data-testid="modal-close-button"
						aria-label="Close modal"
					>
						<X />
					</button>
				{/if}

				{#if title}
					<h3
						id={title_id}
						class="pt-5 pr-14 pl-4 text-lg leading-6 font-medium text-gray-900 sm:pl-6"
						data-testid="modal-title"
					>
						{title}
					</h3>
				{/if}

				{#if content_text}
					<p
						class={[
							'px-4 pt-5 text-sm text-gray-600 sm:px-6',
							!title && show_close_button && 'pr-14 sm:pr-14',
						]}
						data-testid="modal-content"
					>
						{content_text}
					</p>
				{/if}
			</div>
		</div>
	</dialog>
{/if}
