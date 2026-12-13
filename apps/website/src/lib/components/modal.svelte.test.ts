import { describe, expect, test, vi } from 'vite-plus/test';
import { page, userEvent } from 'vite-plus/test/browser';
import { render } from 'vitest-browser-svelte';
import Modal from './modal.svelte';

describe('Modal Component', () => {
	describe('Initial Rendering', () => {
		test('should not render when is_open is false', async () => {
			await render(Modal, {
				is_open: false,
				title: 'Test Modal',
			});

			const modal = page.getByTestId('modal');
			await expect.element(modal).not.toBeInTheDocument();
		});

		test('should render when is_open is true', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Test Modal',
			});

			const modal = page.getByTestId('modal');
			const backdrop = page.getByTestId('modal-backdrop');
			const title = page.getByTestId('modal-title');

			await expect.element(modal).toBeInTheDocument();
			await expect.element(backdrop).toBeInTheDocument();
			await expect.element(title).toHaveTextContent('Test Modal');
		});

		test('should render with custom props', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Custom Modal',
				size: 'lg',
				content_text: 'This is modal content',
				show_close_button: true,
			});

			const modal = page.getByTestId('modal');
			const title = page.getByTestId('modal-title');
			const content = page.getByTestId('modal-content');
			const close_button = page.getByTestId('modal-close-button');

			await expect.element(modal).toHaveClass('sm:max-w-2xl'); // lg size
			await expect.element(title).toHaveTextContent('Custom Modal');
			await expect
				.element(content)
				.toHaveTextContent('This is modal content');
			await expect.element(close_button).toBeInTheDocument();
		});
	});

	describe('Modal Sizes', () => {
		const sizes = [
			{ size: 'sm', expected_class: 'sm:max-w-sm' },
			{ size: 'md', expected_class: 'sm:max-w-lg' },
			{ size: 'lg', expected_class: 'sm:max-w-2xl' },
			{ size: 'xl', expected_class: 'sm:max-w-4xl' },
		] as const;

		sizes.forEach(({ size, expected_class }) => {
			test(`should apply correct CSS classes for ${size} size`, async () => {
				await render(Modal, {
					is_open: true,
					size,
					title: 'Size Test',
				});

				const modal = page.getByTestId('modal');
				await expect.element(modal).toHaveClass(expected_class);
			});
		});
	});

	describe('Close Button', () => {
		test('should show close button when show_close_button is true', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Modal with Close',
				show_close_button: true,
			});

			const close_button = page.getByTestId('modal-close-button');
			await expect.element(close_button).toBeInTheDocument();
			await expect
				.element(close_button)
				.toHaveAttribute('aria-label', 'Close modal');
		});

		test('should hide close button when show_close_button is false', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Modal without Close',
				show_close_button: false,
			});

			const close_button = page.getByTestId('modal-close-button');
			await expect.element(close_button).not.toBeInTheDocument();
		});
	});

	describe('Content Rendering', () => {
		test('should render title when provided', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Modal Title',
			});

			const title = page.getByTestId('modal-title');
			await expect.element(title).toBeInTheDocument();
			await expect.element(title).toHaveTextContent('Modal Title');
		});

		test('should not render title section when title is empty', async () => {
			await render(Modal, {
				is_open: true,
				title: '',
			});

			const title = page.getByTestId('modal-title');
			await expect.element(title).not.toBeInTheDocument();
		});

		test('should render content when content_text is provided', async () => {
			await render(Modal, {
				is_open: true,
				content_text: 'This is the modal content',
			});

			const content = page.getByTestId('modal-content');
			await expect.element(content).toBeInTheDocument();
			await expect
				.element(content)
				.toHaveTextContent('This is the modal content');
		});

		test('should not render content section when content_text is empty', async () => {
			await render(Modal, {
				is_open: true,
				content_text: '',
			});

			const content = page.getByTestId('modal-content');
			await expect.element(content).not.toBeInTheDocument();
		});
	});

	describe('User Interactions', () => {
		test('should handle close button click', async () => {
			let is_closed = false;

			await render(Modal, {
				is_open: true,
				title: 'Test Modal',
				show_close_button: true,
				onclose: () => {
					is_closed = true;
				},
			});

			const close_button = page.getByTestId('modal-close-button');
			await close_button.click();

			expect(is_closed).toBe(true);
		});

		test('should handle backdrop click when close_on_backdrop_click is true', async () => {
			let is_closed = false;

			await render(Modal, {
				is_open: true,
				title: 'Test Modal',
				close_on_backdrop_click: true,
				onclose: () => {
					is_closed = true;
				},
			});

			// Click on the modal container at coordinates outside the modal content
			// The container has the click handler, so we click at the top-left corner
			const modal_container = page.getByTestId('modal-container');
			await modal_container.click({ position: { x: 10, y: 10 } });

			expect(is_closed).toBe(true);
		});

		test('Escape requests closure but the parent controls visibility', async () => {
			const onclose = vi.fn();
			const view = await render(Modal, { is_open: true, onclose });
			const dialog = page.getByRole('dialog');

			await userEvent.keyboard('{Escape}');
			expect(onclose).toHaveBeenCalledOnce();
			await expect.element(dialog).toBeVisible();
			await view.rerender({ is_open: false });
			await expect.element(dialog).not.toBeInTheDocument();
		});

		test('disabling Escape prevents native dismissal', async () => {
			const onclose = vi.fn();
			await render(Modal, {
				is_open: true,
				close_on_escape: false,
				onclose,
			});
			await userEvent.keyboard('{Escape}');
			expect(onclose).not.toHaveBeenCalled();
			await expect.element(page.getByRole('dialog')).toBeVisible();
		});
	});

	describe('Accessibility', () => {
		test('should have proper ARIA attributes', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Accessible Modal',
			});

			const modal = page.getByRole('dialog', {
				name: 'Accessible Modal',
			});
			await expect.element(modal).toHaveRole('dialog');
			await expect
				.element(modal)
				.toHaveAttribute('aria-modal', 'true');
			await expect.element(modal).toHaveAttribute('aria-labelledby');
			expect(modal.element().matches(':modal')).toBe(true);
		});

		test('should not have aria-labelledby when no title', async () => {
			await render(Modal, {
				is_open: true,
			});

			const modal = page.getByRole('dialog', { name: 'Modal' });
			await expect
				.element(modal)
				.not.toHaveAttribute('aria-labelledby');
		});

		test('keeps forward and reverse Tab on the only control', async () => {
			await render(Modal, { is_open: true, title: 'Settings' });
			const dialog = page.getByRole('dialog', { name: 'Settings' });
			const close_button = dialog.getByRole('button', {
				name: 'Close modal',
			});

			await expect.element(dialog).toHaveFocus();
			for (const keys of [
				'{Tab}',
				'{Tab}',
				'{Shift>}{Tab}{/Shift}',
			]) {
				await userEvent.keyboard(keys);
				await expect.element(close_button).toHaveFocus();
			}
		});

		test('keeps focus on the dialog when there is no close button', async () => {
			await render(Modal, {
				is_open: true,
				show_close_button: false,
			});
			const dialog = page.getByRole('dialog');
			for (const keys of ['{Tab}', '{Shift>}{Tab}{/Shift}']) {
				await userEvent.keyboard(keys);
				await expect.element(dialog).toHaveFocus();
			}
		});

		test('restores the previous body overflow on close and unmount', async () => {
			const original = document.body.style.overflow;
			try {
				document.body.style.overflow = 'scroll';
				const view = await render(Modal, { is_open: false });
				expect(document.body.style.overflow).toBe('scroll');
				await view.rerender({ is_open: true });
				await expect
					.element(document.body)
					.toHaveStyle({ overflow: 'hidden' });
				await view.rerender({ is_open: false });
				expect(document.body.style.overflow).toBe('scroll');
				await view.rerender({ is_open: true });
				await view.unmount();
				expect(document.body.style.overflow).toBe('scroll');
			} finally {
				document.body.style.overflow = original;
			}
		});
	});

	describe('Modal Structure', () => {
		test('should render all structural elements', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Complete Modal',
				content_text: 'Modal content',
			});

			const backdrop = page.getByTestId('modal-backdrop');
			const container = page.getByTestId('modal-container');
			const modal = page.getByTestId('modal');

			await expect.element(backdrop).toBeInTheDocument();
			await expect.element(container).toBeInTheDocument();
			await expect.element(modal).toBeInTheDocument();

			// Check CSS classes
			await expect.element(backdrop).toHaveClass('fixed');
			await expect.element(backdrop).toHaveClass('inset-0');
			await expect.element(backdrop).toHaveClass('bg-gray-500');
			await expect.element(backdrop).toHaveClass('z-50');
		});
	});

	describe('Edge Cases', () => {
		test('should handle all props combination', async () => {
			await render(Modal, {
				is_open: true,
				title: 'Complex Modal',
				size: 'xl',
				content_text: 'Complex content',
				close_on_backdrop_click: false,
				close_on_escape: false,
				show_close_button: false,
			});

			const modal = page.getByTestId('modal');
			const title = page.getByTestId('modal-title');
			const content = page.getByTestId('modal-content');
			const close_button = page.getByTestId('modal-close-button');

			await expect.element(modal).toHaveClass('sm:max-w-4xl'); // xl size
			await expect.element(title).toHaveTextContent('Complex Modal');
			await expect
				.element(content)
				.toHaveTextContent('Complex content');
			await expect.element(close_button).not.toBeInTheDocument();
		});

		test('should handle minimal props', async () => {
			await render(Modal, {
				is_open: true,
			});

			const modal = page.getByTestId('modal');
			const backdrop = page.getByTestId('modal-backdrop');

			await expect.element(modal).toBeInTheDocument();
			await expect.element(backdrop).toBeInTheDocument();
			await expect.element(modal).toHaveClass('sm:max-w-lg'); // default md size
		});
	});
});
