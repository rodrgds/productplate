## Svelte 5 Runes

- `$state`: Declare reactive state

  ```typescript
  let count = $state(0);
  let user = $state({ name: '', email: '' });
  // For HTML elements (use generic typing):
  let fileInput = $state<HTMLInputElement>();
  ```

- `$derived`: Compute derived values (replaces $: reactive statements)

  ```typescript
  let doubled = $derived(count * 2);
  let fullName = $derived(`${user.firstName} ${user.lastName}`);
  ```

- `$effect`: Manage side effects and lifecycle (replaces $: for side effects)

  ```typescript
  $effect(() => {
  	console.log(`Count is now ${count}`);
  	return () => {
  		// Optional cleanup
  	};
  });
  ```

- `$props`: Declare component props (replaces export let)

  ```typescript
  interface Props {
  	optionalProp?: number;
  	requiredProp: string;
  	error?: { field: string; message: string } | null;
  }

  let { optionalProp = 42, requiredProp, error = null }: Props = $props();
  ```

- `$bindable`: Create two-way bindable props

  ```typescript
  let { bindableProp = $bindable() } = $props();
  ```

- `$inspect`: Debug reactive state (development only)
  ```typescript
  $inspect(count);
  ```

## Svelte 5 Migration Best Practices

### Component Props Pattern

Always use proper TypeScript interfaces for component props to prevent type errors:

```typescript
// ❌ Wrong - causes prop mismatch errors
export let value: string;
export let error: ErrorType | null = null;

// ✅ Correct - use $props with interface
interface Props {
	value: string;
	error?: ErrorType | null;
	customPrompt?: string;
	onOptionChange?: (value: string) => void;
}

let { value, error = null, customPrompt = '', onOptionChange = () => {} }: Props = $props();
```

### Event Handler Migration

```typescript
// ❌ Svelte 4
<button on:click={handleClick}>Click me</button>

// ✅ Svelte 5
<button onclick={handleClick}>Click me</button>
```

### Variable Naming Conflicts

Avoid naming conflicts with runes:

```typescript
// ❌ Causes conflicts with $state rune
export let state: MyState;
let isLoading = $state(false); // Error: state conflict

// ✅ Rename conflicting variables
interface Props {
	state: MyState;
}
let { state: formState }: Props = $props();
let isLoading = $state(false); // Now works
```

### HTML Element References

```typescript
// ❌ Wrong typing
let fileInput: HTMLInputElement = $state();

// ✅ Correct generic typing
let fileInput = $state<HTMLInputElement>();

// Usage with null safety
const handleClick = () => {
	fileInput?.click();
};
```

### Remove Export Statements

When migrating to `$props`, remove conflicting export statements:

```typescript
// ❌ Remove these - they cause redeclaration errors
export const error: ErrorType = null;
export const customPrompt: string = '';

// ✅ Use props destructuring instead
let { error = null, customPrompt = '' }: Props = $props();
```

## UI and Styling

- Use Tailwind CSS v4 for utility-first styling approach.
- Use shadcn-svelte components for prebuilt, customizable UI elements.
- Import Shadcn components from `#lib/components/ui`.
- Install new ones with `bunx --bun shadcn-svelte@latest add <component_name>`. The documentation is available at https://shadcn-svelte.com/docs/installation/sveltekit.
- Use Svelte's built-in transition and animation features.
- Use Lucide for icons.

## Shadcn Color Conventions

- Use `background` and `foreground` convention for colors.
- Define CSS variables with oklch color space function:
  ```css
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  ```
- Usage example:
  ```svelte
  <div class="bg-primary text-primary-foreground">Hello</div>
  ```
- Key color variables:
  - `--background`, `--foreground`: Default body colors
  - `--muted`, `--muted-foreground`: Muted backgrounds
  - `--card`, `--card-foreground`: Card backgrounds
  - `--popover`, `--popover-foreground`: Popover backgrounds
  - `--border`: Default border color
  - `--input`: Input border color
  - `--primary`, `--primary-foreground`: Primary button colors
  - `--secondary`, `--secondary-foreground`: Secondary button colors
  - `--accent`, `--accent-foreground`: Accent colors
  - `--destructive`, `--destructive-foreground`: Destructive action colors
  - `--ring`: Focus ring color
  - `--radius`: Border radius for components

## SvelteKit 3 Conventions

- SvelteKit options live in `sveltekit({ ... })` inside `vite.config.ts`. There is no `svelte.config.js`.
- Import shared code with subpath imports: `#lib/...` for `src/lib` and `#convex/...` for `src/convex`. Keep file extensions (`#lib/utils.js`, `#lib/constants.ts`).
- Declare every environment variable in `src/env.ts` with `defineEnvVars`, then import it from `$app/env/public` or `$app/env/private`. `$env/*` is deprecated.
- `resolve()` from `$app/paths` takes a route ID (`resolve('/blog/[slug]', { slug })`) or a pathname without a leading slash (`resolve('dashboard')`).
- Hook types (`Handle`, `HandleServerError`) come from `@sveltejs/kit/hooks`. `handleError` receives every error with a `kind`.
- Call `redirect()` and `error()` without `throw`.
- The app deploys to Cloudflare Workers with `@sveltejs/adapter-cloudflare`. `bun run dev` and `bun run preview` run on Cloudflare's local runtime.

## Component Development

- Create .svelte files for Svelte components.
- Use .svelte.ts files for component logic and state machines.
- Implement proper component composition and reusability.
- Use Svelte's props for data passing.
- Use Svelte's reactive declarations for local state management.

## State Management

- Use classes for complex state management (state machines):

  ```typescript
  // counter.svelte.ts
  class Counter {
  	count = $state(0);
  	incrementor = $state(1);

  	increment() {
  		this.count += this.incrementor;
  	}

  	resetCount() {
  		this.count = 0;
  	}

  	resetIncrementor() {
  		this.incrementor = 1;
  	}
  }

  export const counter = new Counter();
  ```

- Use in components:

  ```svelte
  <script lang="ts">
  	import { counter } from './counter.svelte.ts';
  </script>

  <button onclick={() => counter.increment()}>
  	Count: {counter.count}
  </button>
  ```

## Routing and Pages

- Use SvelteKit's file-based routing system in the src/routes/ directory.
- Implement dynamic routes using [slug] syntax.
- Use load functions for server-side data fetching and pre-rendering.
- Implement proper error handling with +error.svelte pages.

## Server-Side Rendering (SSR) and Static Site Generation (SSG)

- Use SvelteKit SSR for dynamic content where it fits.
- Implement SSG for static pages using prerender option.

## Performance Optimization

- Use Svelte's compile-time optimizations.
- Use `{#key}` blocks to force re-rendering of components when needed.
- Implement code splitting using dynamic imports for large applications.
- Profile and monitor performance using browser developer tools.
- Use `$effect.tracking()` to optimize effect dependencies.
- Minimize client-side JavaScript; use SvelteKit SSR and SSG where they fit.
- Implement proper lazy loading for images and other assets.

## Data Fetching and API Routes

- Use load functions for server-side data fetching.
- Implement proper error handling for data fetching operations.
- Create API routes in the src/routes/api/ directory.
- Implement proper request handling and response formatting in API routes.
- Use SvelteKit's hooks for global API middleware.

## Remote Functions

SvelteKit remote functions provide type-safe client-server calls. They let client code call server functions with generated types.

For a comprehensive guide on using `query`, `form`, `command`, and `prerender`, as well as best practices for validation, optimistic updates, and security, please read the svelte remote-functions documentation before trying to implement something related.

## Forms and Actions

For new forms, use the modern shadcn-svelte Form components with Formsnap v2:

### Recommended Form Pattern

```typescript
// 1. Define the schema with zod 4 (src/lib/forms/schemas.ts)
const formSchema = z.object({
	email: z.string().trim().pipe(z.email('Enter a valid email address.')).default(''),
	password: z.string().min(8, 'Password must be at least 8 characters.').default('')
});

// 2. In +page.server.ts
import { fail, superValidate } from 'sveltekit-superforms';
import { zod } from 'sveltekit-superforms/adapters/zod4';

export const actions = {
	default: async ({ request }) => {
		const form = await superValidate(request, zod(formSchema));
		if (!form.valid) return fail(400, { form });
		return { form };
	}
};

// 3. In the component
import * as Form from '#lib/components/ui/form/index.js';
import { superForm } from 'sveltekit-superforms';
import { zodClient } from 'sveltekit-superforms/adapters/zod4';

const form = superForm(data.form, { validators: zodClient(formSchema) });
const { form: formData, enhance } = form;
```

### Form Component Structure

```svelte
<form method="POST" use:enhance>
	<Form.Field {form} name="email">
		<Form.Control>
			{#snippet children({ props })}
				<Form.Label>Email</Form.Label>
				<Input {...props} type="email" bind:value={$formData.email} />
			{/snippet}
		</Form.Control>
		<Form.FieldErrors />
	</Form.Field>

	<Form.Button>Submit</Form.Button>
</form>
```

### Form Best Practices

- Use shadcn-svelte Form components for new forms: https://shadcn-svelte.com/docs/components/form
- Implement proper Zod validation schemas
- Use SvelteKit's form actions for server-side form handling
- Use progressive enhancement for JavaScript-optional form submissions
- Always include proper ARIA attributes and field descriptions for accessibility

## Accessibility

- Ensure proper semantic HTML structure in Svelte components.
- Implement ARIA attributes where necessary.
- Ensure keyboard navigation support for interactive elements.
- Use Svelte's bind:this for managing focus programmatically.

## Key Conventions

1. Embrace Svelte's simplicity and avoid over-engineering solutions.
2. Use SvelteKit for full-stack applications with SSR and API routes.
3. Prioritize Web Vitals (LCP, FID, CLS) for performance optimization.
4. Use environment variables for configuration management.
5. Follow Svelte's best practices for component composition and state management.
6. Ensure cross-browser compatibility by testing on multiple platforms.
7. Keep your Svelte and SvelteKit versions up to date.
8. Use `bun` for all package management operations.

## Official Documentation

- Svelte: https://svelte.dev/llms-medium.txt
- SvelteKit: https://svelte.dev/docs/kit/llms.txt
- Migrating to SvelteKit 3: https://svelte.dev/docs/kit/migrating-to-sveltekit-3
- Svelte CLI: https://svelte.dev/docs/cli/llms.txt
- The Svelte MCP server in `.mcp.json` serves current docs and an autofixer.

Browse them if something from our internal docs and rules is not clear enough or is missing some details.
