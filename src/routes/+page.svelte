<script lang="ts">
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import TerminalIcon from '@lucide/svelte/icons/terminal';
	import { resolve } from '$app/paths';
	import AppLogo from '#lib/components/app-logo.svelte';
	import CreateCommand from '#lib/components/landing/create-command.svelte';
	import LandingNav from '#lib/components/landing/landing-nav.svelte';
	import WaitlistForm from '#lib/components/waitlist-form.svelte';
	import { getBrowserTelemetry } from '#lib/telemetry-browser.ts';
	import * as Accordion from '#lib/components/ui/accordion/index.ts';
	import { Badge } from '#lib/components/ui/badge/index.ts';
	import { Button } from '#lib/components/ui/button/index.ts';
	import {
		APP_DESCRIPTION,
		APP_NAME,
		APP_OG_IMAGE_URL,
		APP_SOCIAL_DESCRIPTION,
		APP_SOCIAL_TITLE,
		APP_TWITTER_CARD,
		APP_URL
	} from '#lib/constants.ts';

	const githubUrl = 'https://github.com/rodrgds/productplate';
	const docsUrl = 'https://github.com/rodrgds/productplate/blob/main/README.md';
	const securityUrl = 'https://github.com/rodrgds/productplate/blob/main/SECURITY.md';
	const kickstartUrl = 'https://github.com/rodrgds/productplate/blob/main/START_HERE.md';
	const to = { demo: resolve('auth/demo') };
	const createCommand = 'bun create product-plate my-app';

	function captureLandingCta(source: string) {
		getBrowserTelemetry().capture('landing_cta_clicked', {
			path: location.pathname,
			source
		});
	}

	const productSurfaces = [
		{
			number: '01',
			title: 'A real authenticated app shell',
			detail: 'Dashboard, profile, settings, admin, onboarding, and protected route patterns.'
		},
		{
			number: '02',
			title: 'Serious product building blocks',
			detail: 'Forms, uploads, rich text, graph UI, maps, 3D, and streaming AI.'
		},
		{
			number: '03',
			title: 'The backend is already connected',
			detail: 'Convex data, Better Auth, Autumn billing, storage, tests, and Cloudflare deployment.'
		}
	] as const;

	const kickstartSteps = [
		{
			number: '1',
			title: 'Open the demo',
			detail:
				'Try the dashboard, workspace, editor, workflow graph, and AI assistant before you commit.'
		},
		{
			number: '2',
			title: 'Brief your agent',
			detail:
				'Give it the product name, audience, and launch goal. It proposes what to keep, remove, and reshape.'
		},
		{
			number: '3',
			title: 'Own ordinary code',
			detail:
				'The agent renames, rewrites, removes demo surfaces, and checks the result. What remains is plain SvelteKit and Convex code.'
		}
	] as const;

	const profiles = [
		{ name: 'prelaunch', detail: 'Landing page, waitlist, SEO, legal pages, and email.' },
		{ name: 'solo-saas', detail: 'Auth, onboarding, billing, settings, support, and admin.' },
		{
			name: 'team-saas',
			detail: 'solo-saas plus organizations, roles, invites, notifications, and audit history.'
		},
		{
			name: 'ai-saas',
			detail: 'solo-saas plus AI chat, model settings, rate limits, and usage-based billing.'
		}
	] as const;

	interface StackIcon {
		name: string;
		src: string;
		invertInDark?: boolean;
	}

	const stackIcons = {
		svelte: { name: 'SvelteKit', src: '/stack/svelte.svg' },
		convex: { name: 'Convex', src: '/stack/convex.png' },
		betterAuth: { name: 'Better Auth', src: '/stack/better-auth.svg', invertInDark: true },
		autumn: { name: 'Autumn', src: '/stack/autumn.svg' },
		tailwind: { name: 'Tailwind CSS', src: '/stack/tailwindcss.svg' },
		typescript: { name: 'TypeScript', src: '/stack/typescript.svg' },
		aiSdk: { name: 'AI SDK', src: '/stack/aisdk.png', invertInDark: true },
		bun: { name: 'Bun', src: '/stack/bun.svg' },
		cloudflare: { name: 'Cloudflare', src: '/stack/cloudflare.svg' }
	} as const satisfies Record<string, StackIcon>;

	const stackStrip: readonly StackIcon[] = [
		stackIcons.svelte,
		stackIcons.convex,
		stackIcons.betterAuth,
		stackIcons.autumn,
		stackIcons.tailwind,
		stackIcons.typescript,
		stackIcons.aiSdk,
		stackIcons.bun,
		stackIcons.cloudflare
	];

	const stackRows: readonly { label: string; value: string; icons: readonly StackIcon[] }[] = [
		{
			label: 'Application',
			value: 'SvelteKit 3, Svelte 5, Vite 8, TypeScript, Tailwind CSS v4, shadcn-svelte',
			icons: [stackIcons.svelte, stackIcons.typescript, stackIcons.tailwind]
		},
		{
			label: 'Backend',
			value: 'Convex functions, realtime data, storage, typed APIs',
			icons: [stackIcons.convex]
		},
		{
			label: 'Accounts',
			value: 'Better Auth with email, password, OAuth, protected routes',
			icons: [stackIcons.betterAuth]
		},
		{
			label: 'Revenue',
			value: 'Autumn billing with checkout and customer portal',
			icons: [stackIcons.autumn]
		},
		{
			label: 'AI',
			value: 'AI SDK 7, streaming assistant UI, Markdown, tool calls',
			icons: [stackIcons.aiSdk]
		},
		{
			label: 'Delivery',
			value: 'Bun, Vitest, Playwright, Cloudflare Workers',
			icons: [stackIcons.bun, stackIcons.cloudflare]
		}
	];

	const faq = [
		{
			question: 'Is this another generic SaaS template?',
			answer:
				'It is a working starter, but it is designed to stop looking like one quickly. START_HERE.md gives your coding agent a concrete process for choosing one product shape, deleting the unused surfaces, and updating the repo around the product you are actually building.'
		},
		{
			question: 'What can I remove safely?',
			answer:
				'Billing, AI, the editor, graph, 3D, admin, and the public demo are intentionally separated. The kickstart flow asks which pieces matter, then removes the rest instead of leaving a permanent showcase app.'
		},
		{
			question: 'What works before I customize it?',
			answer:
				'Authentication, onboarding, profiles, protected routes, billing scaffolding, realtime Convex data, file uploads, AI chat patterns, tests, and Cloudflare deployment configuration are already in the repository.'
		},
		{
			question: 'Do I need to adopt a framework on top of SvelteKit?',
			answer:
				'No. Product Plate is ordinary SvelteKit and Convex application code. The components and routes are yours to edit, move, or delete.'
		},
		{
			question: 'Can I use it commercially?',
			answer: 'Yes. Product Plate is MIT licensed for personal, commercial, and open-source work.'
		}
	] as const;
</script>

<svelte:head>
	<title>{APP_NAME} | SvelteKit starter for real products</title>
	<meta name="description" content={APP_DESCRIPTION} />
	<link rel="canonical" href={APP_URL} />
	<meta property="og:site_name" content={APP_NAME} />
	<meta property="og:title" content={APP_SOCIAL_TITLE} />
	<meta property="og:description" content={APP_SOCIAL_DESCRIPTION} />
	<meta property="og:type" content="website" />
	<meta property="og:url" content={APP_URL} />
	<meta property="og:image" content={APP_OG_IMAGE_URL} />
	<meta property="og:image:secure_url" content={APP_OG_IMAGE_URL} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content="Product Plate SvelteKit product starter" />
	<meta name="twitter:card" content={APP_TWITTER_CARD} />
	<meta name="twitter:title" content={APP_SOCIAL_TITLE} />
	<meta name="twitter:description" content={APP_SOCIAL_DESCRIPTION} />
	<meta name="twitter:image" content={APP_OG_IMAGE_URL} />
</svelte:head>

<a
	href="#main-content"
	class="sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:block focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-foreground focus:shadow-lg"
>
	Skip to content
</a>

<div class="min-h-screen overflow-x-hidden bg-background text-foreground">
	<LandingNav />

	<main id="main-content">
		<section class="relative border-b">
			<div class="landing-grid pointer-events-none absolute inset-0"></div>
			<div class="relative mx-auto max-w-7xl px-5 pt-12 pb-8 sm:px-8 sm:pt-16 lg:pt-18">
				<div class="max-w-4xl">
					<Badge variant="outline" class="bg-background">
						<span class="size-1.5 rounded-full bg-[var(--signal)]"></span>
						Open source, MIT licensed
					</Badge>
					<h1
						class="mt-6 text-5xl leading-[1.02] font-semibold text-balance sm:text-6xl lg:text-7xl"
					>
						SvelteKit starter, ready to become your product.
					</h1>

					<p class="mt-5 max-w-2xl text-lg leading-8 text-muted-foreground sm:text-xl">
						Generate a focused prelaunch, solo, team, or AI product with auth, billing, data, tests,
						and deployment already connected.
					</p>
					<div class="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start">
						<Button
							href={to.demo}
							size="lg"
							class="h-11 sm:hidden"
							onclick={() => captureLandingCta('hero_demo')}
						>
							Open live demo
							<ArrowRightIcon data-icon="inline-end" />
						</Button>
						<CreateCommand
							command={createCommand}
							class="sm:w-[24rem]"
							oncopy={() => captureLandingCta('hero_create')}
						/>
						<Button
							href={to.demo}
							variant="outline"
							size="lg"
							class="hidden h-11 px-4 sm:inline-flex"
							onclick={() => captureLandingCta('hero_demo')}
						>
							Open live demo
							<ArrowRightIcon data-icon="inline-end" />
						</Button>
					</div>
					<div class="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
						<span class="flex items-center gap-2"><CheckIcon class="size-4" /> Bun-native</span>
						<span class="flex items-center gap-2"><CheckIcon class="size-4" /> Type-safe</span>
						<span class="flex items-center gap-2"
							><CheckIcon class="size-4" /> Production-ready patterns</span
						>
					</div>
				</div>

				<div
					class="mt-9 overflow-hidden rounded-xl border bg-card p-2 shadow-[0_24px_70px_oklch(0.2_0.006_95/0.12)] sm:p-3"
				>
					<div class="flex h-9 items-center gap-2 border-b px-2 sm:px-3">
						<span class="size-2 rounded-full bg-[oklch(0.7_0.18_28)]"></span>
						<span class="size-2 rounded-full bg-[oklch(0.8_0.16_85)]"></span>
						<span class="size-2 rounded-full bg-[oklch(0.7_0.16_150)]"></span>
						<span class="ml-2 text-xs text-muted-foreground"
							>productplate.kraktoos.workers.dev/dashboard</span
						>
					</div>
					<img
						src="/screenshots/dashboard.png"
						alt="Product Plate workbench with live account and workspace status"
						class="mt-2 block h-auto w-full rounded-md border"
						width="1440"
						height="1100"
						fetchpriority="high"
					/>
				</div>
			</div>
		</section>

		<section aria-label="Built with" class="border-b bg-muted/25">
			<div
				class="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 sm:px-8 lg:flex-row lg:items-center lg:justify-between"
			>
				<p class="shrink-0 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
					Built with
				</p>
				<ul class="flex flex-wrap items-center gap-x-6 gap-y-3">
					{#each stackStrip as item (item.name)}
						<li class="flex items-center gap-2 text-sm font-medium text-foreground/85">
							<img
								src={item.src}
								alt=""
								width="16"
								height="16"
								class={['size-4 shrink-0 object-contain', item.invertInDark && 'dark:invert']}
								loading="lazy"
							/>
							<span>{item.name}</span>
						</li>
					{/each}
				</ul>
			</div>
		</section>

		<section id="product" class="py-20 sm:py-28">
			<div class="mx-auto max-w-7xl px-5 sm:px-8">
				<div class="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
					<div>
						<p class="text-sm font-semibold text-[var(--signal-text)]">What is already here</p>
						<h2 class="mt-4 text-4xl leading-tight font-semibold text-balance sm:text-5xl">
							A working product, not a feature checklist.
						</h2>
						<p class="mt-5 max-w-xl text-lg leading-8 text-muted-foreground">
							Open the demo and inspect real routes. The pieces already work together.
						</p>
					</div>
					<div class="divide-y border-y">
						{#each productSurfaces as surface (surface.number)}
							<div class="grid grid-cols-[3rem_1fr] gap-4 py-6 sm:grid-cols-[4rem_1fr] sm:py-7">
								<span class="text-sm font-semibold text-[var(--signal-text)]">{surface.number}</span
								>
								<div>
									<h3 class="text-lg font-semibold">{surface.title}</h3>
									<p class="mt-2 max-w-xl leading-7 text-muted-foreground">{surface.detail}</p>
								</div>
							</div>
						{/each}
					</div>
				</div>

				<div class="mt-14 grid items-start gap-5 lg:grid-cols-[1.08fr_0.92fr]">
					<figure class="self-start overflow-hidden rounded-lg border bg-card p-2">
						<img
							src="/screenshots/onboarding-filled.png"
							alt="Product Plate onboarding flow"
							class="block aspect-[4/3] w-full rounded-md border object-cover object-top"
							width="1440"
							height="1100"
							loading="lazy"
						/>
						<figcaption class="px-2 pt-3 pb-1 text-sm text-muted-foreground">
							Onboarding and profile creation
						</figcaption>
					</figure>
					<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
						<figure class="overflow-hidden rounded-lg border bg-card p-2">
							<img
								src="/screenshots/editor.png"
								alt="Product Plate rich text editor"
								class="block aspect-[16/9] w-full rounded-md border object-cover object-top"
								width="1440"
								height="1100"
								loading="lazy"
							/>
							<figcaption class="px-2 pt-3 pb-1 text-sm text-muted-foreground">
								Rich text and upload patterns
							</figcaption>
						</figure>
						<figure class="overflow-hidden rounded-lg border bg-card p-2">
							<img
								src="/screenshots/flow.png"
								alt="Product Plate workflow editor"
								class="block aspect-[16/9] w-full rounded-md border object-cover object-top"
								width="1440"
								height="1100"
								loading="lazy"
							/>
							<figcaption class="px-2 pt-3 pb-1 text-sm text-muted-foreground">
								Graph and workflow foundations
							</figcaption>
						</figure>
					</div>
				</div>
			</div>
		</section>

		<section id="kickstart" class="bg-[var(--signal-strong)] text-[var(--signal-foreground)]">
			<div
				class="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-2 lg:gap-20"
			>
				<div>
					<p class="text-sm font-semibold text-[var(--signal-soft)]">The useful difference</p>

					<h2 class="mt-4 text-4xl leading-tight font-semibold text-balance sm:text-5xl">
						Clone it. Brief it. Make it yours.
					</h2>

					<p
						class="mt-5 max-w-xl text-lg leading-8 text-[color-mix(in_oklch,var(--signal-foreground)_90%,transparent)]"
					>
						Most starters leave you with a renamed dashboard. Product Plate includes
						<code class="font-mono text-base">START_HERE.md</code>, a concrete brief that turns the
						template into the first coherent version of your product.
					</p>
					<div class="mt-8">
						<Button href={kickstartUrl} variant="secondary" size="lg">
							<TerminalIcon data-icon="inline-start" />
							Read the kickstart prompt
						</Button>
					</div>
				</div>

				<div
					class="divide-y divide-[color-mix(in_oklch,var(--signal-foreground)_18%,transparent)] border-y border-[color-mix(in_oklch,var(--signal-foreground)_18%,transparent)]"
				>
					{#each kickstartSteps as step (step.number)}
						<div class="grid grid-cols-[3rem_1fr] gap-4 py-6 sm:grid-cols-[4rem_1fr]">
							<span class="font-mono text-sm text-[var(--signal-soft)]"
								>{step.number.padStart(2, '0')}</span
							>
							<div>
								<h3 class="text-lg font-semibold">{step.title}</h3>
								<p
									class="mt-2 leading-7 text-[color-mix(in_oklch,var(--signal-foreground)_90%,transparent)]"
								>
									{step.detail}
								</p>
							</div>
						</div>
					{/each}
				</div>
			</div>
		</section>

		<section id="stack" class="border-b py-20 sm:py-28">
			<div class="mx-auto max-w-7xl px-5 sm:px-8">
				<div class="grid gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20">
					<div>
						<p class="text-sm font-semibold text-[var(--signal-text)]">Profiles and stack</p>
						<h2 class="mt-4 text-4xl leading-tight font-semibold text-balance sm:text-5xl">
							Opinionated where it saves time.
						</h2>
						<p class="mt-5 max-w-lg text-lg leading-8 text-muted-foreground">
							<code class="font-mono text-base">bun create product-plate</code> asks for one profile and
							generates only what it needs. Every profile runs on the same stack. Other billing and marketing
							scaffolds stay inactive until the kickstart process selects them.
						</p>
					</div>
					<div class="flex flex-col gap-10">
						<div>
							<h3 class="text-sm font-semibold">Profiles</h3>
							<dl class="mt-3 border-t">
								{#each profiles as profile (profile.name)}
									<div class="grid gap-1 border-b py-4 sm:grid-cols-[9rem_1fr] sm:gap-6">
										<dt><code class="font-mono text-sm font-medium">{profile.name}</code></dt>
										<dd class="leading-7 text-muted-foreground">{profile.detail}</dd>
									</div>
								{/each}
							</dl>
						</div>
						<div>
							<h3 class="text-sm font-semibold">Default stack</h3>
							<dl class="mt-3 grid border-t sm:grid-cols-2 sm:gap-x-8">
								{#each stackRows as row (row.label)}
									<div class="border-b py-4">
										<dt class="flex items-center justify-between gap-3 text-sm font-medium">
											<span>{row.label}</span>
											<span class="flex items-center gap-2">
												{#each row.icons as icon (icon.name)}
													<img
														src={icon.src}
														alt={icon.name}
														title={icon.name}
														width="16"
														height="16"
														class={[
															'size-4 shrink-0 object-contain',
															icon.invertInDark && 'dark:invert'
														]}
														loading="lazy"
													/>
												{/each}
											</span>
										</dt>
										<dd class="mt-1.5 text-sm leading-6 text-muted-foreground">{row.value}</dd>
									</div>
								{/each}
							</dl>
						</div>
					</div>
				</div>
			</div>
		</section>

		<section id="faq" class="border-y bg-muted/45 py-20 sm:py-28">
			<div
				class="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-20"
			>
				<div>
					<p class="text-sm font-semibold text-[var(--signal-text)]">FAQ</p>
					<h2 class="mt-4 text-4xl leading-tight font-semibold text-balance sm:text-5xl">
						Before you fork.
					</h2>
					<p class="mt-5 max-w-md text-lg leading-8 text-muted-foreground">
						The short version: it is open-source product code with a disciplined path out of
						template mode.
					</p>
				</div>
				<Accordion.Root type="single" class="w-full" value="item-1">
					{#each faq as item, index (item.question)}
						<Accordion.Item value={`item-${index + 1}`}>
							<Accordion.Trigger class="text-left text-base">{item.question}</Accordion.Trigger>
							<Accordion.Content class="max-w-2xl text-base leading-7 text-muted-foreground">
								{item.answer}
							</Accordion.Content>
						</Accordion.Item>
					{/each}
				</Accordion.Root>
			</div>
		</section>

		<section class="border-b py-16 sm:py-20">
			<div class="mx-auto max-w-7xl px-5 sm:px-8">
				<div class="max-w-2xl">
					<p class="text-sm font-semibold text-[var(--signal-text)]">Release updates</p>
					<h2 class="mt-3 text-3xl font-semibold text-balance sm:text-4xl">
						Know when the next profile ships.
					</h2>
					<p class="mt-4 mb-6 leading-7 text-muted-foreground">
						Get concise Product Plate release notes. Unsubscribe from any email.
					</p>
					<WaitlistForm submitLabel="Get release notes" />
				</div>
			</div>
		</section>

		<section class="bg-foreground text-background">
			<div
				class="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-5 py-16 sm:px-8 sm:py-20 md:flex-row md:items-end"
			>
				<div>
					<p class="text-sm font-semibold text-background/65">Start from something real</p>
					<h2 class="mt-4 max-w-2xl text-4xl leading-tight font-semibold text-balance sm:text-5xl">
						Spend the first week on the product.
					</h2>
				</div>
				<div class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-start">
					<Button
						href={to.demo}
						variant="secondary"
						size="lg"
						class="h-11 sm:hidden"
						onclick={() => captureLandingCta('footer_demo')}
					>
						Open live demo
						<ArrowRightIcon data-icon="inline-end" />
					</Button>
					<CreateCommand
						command={createCommand}
						tone="inverse"
						class="sm:w-[24rem]"
						oncopy={() => captureLandingCta('footer_create')}
					/>
					<Button
						href={githubUrl}
						variant="outline"
						size="lg"
						class="h-11 border-background/25 bg-transparent px-4 text-background hover:bg-background/10 hover:text-background dark:border-background/25 dark:bg-transparent dark:hover:bg-background/10"
					>
						View source
					</Button>
				</div>
			</div>
		</section>
	</main>

	<footer>
		<div
			class="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 text-sm text-muted-foreground sm:px-8 md:flex-row md:items-center md:justify-between"
		>
			<div class="flex items-center gap-3 text-foreground">
				<AppLogo class="size-7 rounded-md" />
				<span class="font-semibold">Product Plate</span>
				<span class="text-muted-foreground">MIT licensed</span>
			</div>
			<div class="flex flex-wrap gap-x-6 gap-y-2">
				<a href={githubUrl} class="hover:text-foreground">GitHub</a>
				<a href={resolve('theme-builder')} class="hover:text-foreground">Theme builder</a>
				<a href={docsUrl} class="hover:text-foreground">Documentation</a>
				<a href={securityUrl} class="hover:text-foreground">Security</a>
			</div>
		</div>
	</footer>
</div>

<style>
	.landing-grid {
		background-image:
			linear-gradient(
				to right,
				color-mix(in oklch, var(--border) 55%, transparent) 1px,
				transparent 1px
			),
			linear-gradient(
				to bottom,
				color-mix(in oklch, var(--border) 55%, transparent) 1px,
				transparent 1px
			);
		background-size: 48px 48px;
		mask-image: linear-gradient(to bottom, black, transparent 68%);
		opacity: 0.65;
	}
</style>
