# Component Testing

## Overview

This guide covers component testing patterns for Svelte 5 applications
using vitest-browser-svelte. For general testing patterns, see
[Testing Patterns](./testing-patterns). For setup and configuration,
see [Getting Started](./getting-started).

## Essential Setup Pattern

Run component tests in Vitest Browser Mode. Import only the helpers
that each test needs:

```typescript
import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { page, userEvent } from 'vitest/browser';
import { createRawSnippet } from 'svelte';
import { flushSync, untrack } from 'svelte';

// Import your component
import MyComponent from './my-component.svelte';
```

## Locator Patterns

### Basic Locator Usage

```typescript
it('should use semantic locators', async () => {
	await render(MyComponent);

	// ✅ Semantic queries (preferred - test accessibility)
	const submit_button = page.getByRole('button', { name: 'Submit' });
	const email_input = page.getByRole('textbox', { name: 'Email' });
	const email_label = page.getByLabelText('Email address');
	const welcome_text = page.getByText('Welcome');

	// ✅ Test IDs (when semantic queries aren't possible)
	const complex_widget = page.getByTestId('data-visualization');

	// ✅ Always await assertions
	await expect.element(submit_button).toBeInTheDocument();
	await expect.element(email_input).toHaveAttribute('type', 'email');
});
```

### DOM Manipulation Methods

**Important**: Vitest browser locators require `.element()` to access
native DOM methods like `focus()` and `blur()`:

```typescript
it('should access DOM methods through .element()', async () => {
	await render(MyComponent);

	const input = page.getByRole('textbox', { name: 'Email' });

	// ❌ WRONG: focus() doesn't exist on Vitest locators
	// await input.focus();

	// ✅ CORRECT: Use .element() to access native DOM methods
	await input.element().focus();
	await input.element().blur();

	// Note: This is different from Playwright e2e tests where
	// locators have focus() directly: await locator.focus()
});
```

**Why the difference?**

- **Playwright locators** (e2e tests with `@playwright/test`): Have
  `focus()`, `blur()`, etc. directly available
- **Vitest browser locators** (component tests with
  `vitest-browser-svelte`): Require `.element()` to access these
  methods

This design keeps Vitest locators lightweight while providing access
to all native DOM methods when needed.

## Handling Multiple Elements (Strict Mode)

vitest-browser-svelte operates in strict mode - if multiple elements
match, you must specify which one:

```typescript
it('should handle multiple matching elements', async () => {
	await render(NavigationComponent);

	// ❌ FAILS: Strict mode violation if desktop + mobile nav both exist
	// page.getByRole('link', { name: 'Home' });

	// ✅ CORRECT: Use .first(), .nth(), or .last()
	const desktop_home_link = page
		.getByRole('link', { name: 'Home' })
		.first();
	const mobile_home_link = page
		.getByRole('link', { name: 'Home' })
		.last();
	const second_link = page.getByRole('link', { name: 'Home' }).nth(1);

	await expect.element(desktop_home_link).toBeInTheDocument();
	await expect.element(mobile_home_link).toBeInTheDocument();
});
```

## Role Confusion Fixes

Common role mistakes and their solutions:

```typescript
it('should use correct element roles', async () => {
	await render(FormComponent);

	// ❌ WRONG: Input role doesn't exist
	// page.getByRole('input', { name: 'Email' });

	// ✅ CORRECT: Use textbox for input elements
	const email_input = page.getByRole('textbox', { name: 'Email' });

	// ❌ WRONG: Looking for link when element has role="button"
	// page.getByRole('link', { name: 'Submit' }); // <a role="button">Submit</a>

	// ✅ CORRECT: Use the actual role attribute
	const submit_link_button = page.getByRole('button', {
		name: 'Submit',
	});

	await expect.element(email_input).toBeInTheDocument();
	await expect.element(submit_link_button).toBeInTheDocument();
});
```

## Component Testing Patterns

### Button Component Pattern

```typescript
import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import Button from './button.svelte';

const children = createRawSnippet(() => ({
	render: () => '<span>Click me</span>',
}));

describe('Button Component', () => {
	it('should render with variant styling', async () => {
		await render(Button, { variant: 'primary', children });

		const button = page.getByRole('button', { name: 'Click me' });
		await expect.element(button).toBeInTheDocument();
		await expect.element(button).toHaveClass('btn-primary');
	});

	it('should handle click events', async () => {
		const click_handler = vi.fn();
		await render(Button, { onclick: click_handler, children });

		const button = page.getByRole('button', { name: 'Click me' });
		await button.click();

		expect(click_handler).toHaveBeenCalledOnce();
	});

	it('should support disabled state', async () => {
		await render(Button, { disabled: true, children });

		const button = page.getByRole('button', { name: 'Click me' });
		await expect.element(button).toBeDisabled();
	});
});
```

### Input Component Pattern

```typescript
describe('Input Component', () => {
	it('should handle user input', async () => {
		await render(Input, { type: 'text', label: 'Full Name' });

		const input = page.getByLabelText('Full Name');
		await input.fill('John Doe');

		await expect.element(input).toHaveValue('John Doe');
	});

	it('should display validation errors', async () => {
		await render(Input, {
			type: 'email',
			label: 'Email',
			error: 'Invalid email format',
		});

		const input = page.getByLabelText('Email');
		const error_message = page.getByText('Invalid email format');

		await expect.element(error_message).toBeInTheDocument();
		await expect
			.element(input)
			.toHaveAttribute('aria-invalid', 'true');
		await expect.element(input).toHaveClass('input-error');
	});

	it('should support different input types', async () => {
		await render(Input, { type: 'password', label: 'Password' });

		const input = page.getByLabelText('Password');
		await expect.element(input).toHaveAttribute('type', 'password');
	});
});
```

### Modal Component Pattern

Check focus when the dialog opens, at both ends of the tab order, and
when the dialog closes. One Tab only tests the first move. For a
dialog with several controls, check that Tab wraps from last to first
and Shift+Tab from first to last.

This example assumes a controlled `Modal`: the parent sets `is_open`,
Escape calls `onclose`, and the dialog initially focuses itself. Its
only control is named `Close modal`. Adapt those props, names and
focus targets to your component. The overflow test applies only if
your modal locks scrolling with an inline body style.

In Vitest Browser Mode, use `toHaveFocus()`. Playwright Test uses
`toBeFocused()`.

```typescript
import { expect, test, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Modal from './modal.svelte';

test('keeps forward and reverse Tab on the only control', async () => {
	await render(Modal, { is_open: true, title: 'Settings' });
	const dialog = page.getByRole('dialog', { name: 'Settings' });
	const close_button = dialog.getByRole('button', {
		name: 'Close modal',
	});

	await expect.element(dialog).toHaveFocus();
	for (const keys of ['{Tab}', '{Tab}', '{Shift>}{Tab}{/Shift}']) {
		await userEvent.keyboard(keys);
		await expect.element(close_button).toHaveFocus();
	}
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

test('restores body overflow when closed', async () => {
	const previous = document.body.style.overflow;
	const view = await render(Modal, { is_open: true });
	await expect
		.element(document.body)
		.toHaveStyle({ overflow: 'hidden' });
	await view.rerender({ is_open: false });
	expect(document.body.style.overflow).toBe(previous);
});
```

To test focus restoration, render the parent with its trigger and
other focusable content. Open the dialog with the keyboard, press
Escape and check that focus returns to the trigger. Try it in the
[interactive example](/components#modal) or see the
[WAI-ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

### Dropdown/Select Component Pattern

```typescript
describe('Dropdown Component', () => {
	it('should open and close on click', async () => {
		const options = [
			{ value: 'option1', label: 'Option 1' },
			{ value: 'option2', label: 'Option 2' },
		];
		await render(Dropdown, { options, label: 'Choose option' });

		const trigger = page.getByRole('button', {
			name: 'Choose option',
		});
		await trigger.click();

		// Dropdown should be open
		const option1 = page.getByRole('option', { name: 'Option 1' });
		await expect.element(option1).toBeInTheDocument();

		// Select an option
		await option1.click();

		// Dropdown should close and show selected value
		await expect.element(trigger).toHaveTextContent('Option 1');
	});

	it('should support keyboard navigation', async () => {
		const options = [
			{ value: 'option1', label: 'Option 1' },
			{ value: 'option2', label: 'Option 2' },
		];
		await render(Dropdown, { options, label: 'Choose option' });

		const trigger = page.getByRole('button', {
			name: 'Choose option',
		});
		await trigger.element().focus();
		await userEvent.keyboard('{Enter}');

		// Navigate with arrow keys
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard('{Enter}');

		await expect.element(trigger).toHaveTextContent('Option 1');
	});
});
```

## Mocking Patterns

### Component Mocking Pattern

```typescript
// Mock child components to isolate testing
vi.mock('./child-component.svelte', () => ({
	default: vi.fn().mockImplementation(() => ({
		$$: {},
		$set: vi.fn(),
		$destroy: vi.fn(),
		$on: vi.fn(),
	})),
}));

describe('Parent Component', () => {
	it('should render with mocked child', async () => {
		await render(ParentComponent);

		// Test parent functionality without child complexity
		const parent_element = page.getByTestId('parent');
		await expect.element(parent_element).toBeInTheDocument();
	});
});
```

### Utility Function Mocking Pattern

```typescript
// Mock utility functions with realistic return values
vi.mock('#lib/utils/api.js', () => ({
	fetch_user_data: vi.fn(() =>
		Promise.resolve({
			id: 1,
			name: 'John Doe',
			email: 'john@example.com',
		}),
	),
	validate_email: vi.fn((email: string) => email.includes('@')),
}));

describe('User Profile Component', () => {
	it('should load user data on mount', async () => {
		await render(UserProfile, { user_id: 1 });

		await expect
			.element(page.getByText('John Doe'))
			.toBeInTheDocument();
		await expect
			.element(page.getByText('john@example.com'))
			.toBeInTheDocument();
	});
});
```

### Store Mocking Pattern

```typescript
// Mock Svelte stores
vi.mock('#lib/stores/user.js', () => ({
	user_store: {
		subscribe: vi.fn((callback) => {
			callback({ id: 1, name: 'Test User' });
			return () => {}; // Unsubscribe function
		}),
		set: vi.fn(),
		update: vi.fn(),
	},
}));

describe('User Dashboard', () => {
	it('should display user information from store', async () => {
		await render(UserDashboard);

		await expect
			.element(page.getByText('Test User'))
			.toBeInTheDocument();
	});
});
```

## Quick Reference

### Essential Patterns Checklist

- Locate controls by role and accessible name.
- Exercise the component with the keyboard as well as the pointer.
- Check both the callback and the visible result when a parent
  controls state.
- For more examples, see the
  [testing checklist](./testing-patterns#essential-patterns-checklist).

### Common Fixes

- If several controls have the same name, narrow the search to the
  relevant dialog or form before choosing by position.
- If a keyboard test fails, check which element has focus before
  sending the next key.

### Anti-Patterns to Avoid

- ❌ Never use containers: `const { container } = render()`
- ❌ Don't ignore strict mode violations
- ❌ Don't assume element roles - verify with browser dev tools
