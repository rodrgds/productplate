import { expect, test, type BrowserContext, type Page } from '@playwright/test';

async function enterDemo(page: Page) {
	await page.goto('/auth/demo');
	const creationForm = page.locator('form');
	await expect(creationForm).toHaveCount(1);
	await expect(creationForm).toHaveAttribute('action', /auth\/demo\/create$/);
	await page.getByRole('button', { name: /Create demo workspace/i }).click();
	await page.waitForURL('**/dashboard');
}

test('home page presents Product Plate and its starter capabilities', async ({ page }) => {
	await page.goto('/');
	await expect(page).toHaveTitle(/Product Plate/);
	await expect(
		page.getByRole('heading', { name: /SvelteKit starter, ready to become your product/i })
	).toBeVisible();
	await expect(page.getByRole('img', { name: /Product Plate workbench/i })).toBeVisible();
	await expect(page.getByRole('link', { name: /Open live demo/i }).first()).toHaveAttribute(
		'href',
		'/auth/demo'
	);
	await expect(page.getByRole('link', { name: /View source/i }).first()).toHaveAttribute(
		'href',
		'https://github.com/rodrgds/productplate'
	);
	await expect(
		page.getByRole('heading', { name: /A working product, not a feature checklist/i })
	).toBeVisible();
	await expect(
		page.getByRole('heading', { name: /Clone it. Brief it. Make it yours/i })
	).toBeVisible();
	await expect(page.getByRole('heading', { name: /Before you fork/i })).toBeVisible();
});

test('mobile landing navigation opens above the sticky header', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');

	await page.getByRole('button', { name: /open navigation/i }).click();

	const sheetTitle = page.locator('[data-slot="sheet-title"]');
	await expect(sheetTitle).toHaveText('Product Plate');

	await expect
		.poll(async () =>
			sheetTitle.evaluate((node) => {
				const rect = node.getBoundingClientRect();
				const elementAtTitleCenter = document.elementFromPoint(
					rect.left + rect.width / 2,
					rect.top + rect.height / 2
				);

				return elementAtTitleCenter === node || node.contains(elementAtTitleCenter);
			})
		)
		.toBe(true);
});

test('landing component gallery presents reusable marketing sections', async ({ page }) => {
	await page.goto('/components');
	await expect(page).toHaveTitle(/Components/);
	await expect(page.getByRole('heading', { name: /Reusable landing sections/i })).toBeVisible();
	await expect(page.getByRole('link', { name: /Hero/i }).first()).toHaveAttribute(
		'href',
		'/components/hero'
	);
	await expect(page.getByRole('link', { name: /Pricing/i }).first()).toHaveAttribute(
		'href',
		'/components/pricing'
	);
});

// The demo allows a few new accounts per client per day, so these tests share one signed-in context.
test.describe('signed-in demo', () => {
	test.describe.configure({ mode: 'serial' });
	let context: BrowserContext;

	test.beforeAll(async ({ browser }, testInfo) => {
		context = await browser.newContext({ baseURL: testInfo.project.use.baseURL });
		await enterDemo(await context.newPage());
	});

	test.afterAll(async () => {
		await context.close();
	});

	test('home entry points signed-in visitors back to the app', async () => {
		const page = await context.newPage();
		await page.goto('/');

		await expect(page.getByRole('link', { name: /Go to app/i }).first()).toHaveAttribute(
			'href',
			'/dashboard'
		);
		await expect(page.getByRole('button', { name: /^Enter$/i })).toHaveCount(0);
	});

	test('demo entry opens the dashboard with sidebar navigation', async () => {
		const page = await context.newPage();
		await page.goto('/dashboard');

		await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Live setup' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute(
			'aria-current',
			'page'
		);
		await expect(page.getByRole('link', { name: 'Assistant', exact: true })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Editor', exact: true })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Map', exact: true })).toBeVisible();
		await expect(page.getByRole('link', { name: '3D scene', exact: true })).toBeVisible();
	});

	test('mobile sidebar user menu stays visible and dismisses after navigation', async () => {
		const page = await context.newPage();
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/dashboard');

		await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
		const mobileSidebar = page.locator('[data-mobile="true"]');
		const userTrigger = mobileSidebar.locator('[data-slot="sidebar-footer"] button');
		await expect(userTrigger).toHaveCount(1);
		await userTrigger.click();

		const userMenu = page.locator('[data-slot="dropdown-menu-content"]');
		await expect(userMenu).toBeVisible();
		await expect
			.poll(async () =>
				userMenu.evaluate((menu) => {
					const rect = menu.getBoundingClientRect();
					const elementAtMenuCenter = document.elementFromPoint(
						rect.left + rect.width / 2,
						rect.top + rect.height / 2
					);

					return elementAtMenuCenter === menu || menu.contains(elementAtMenuCenter);
				})
			)
			.toBe(true);

		await page.getByRole('menuitem', { name: 'Account' }).click();
		await expect(page).toHaveURL(/\/settings$/);
		await expect(mobileSidebar).toBeHidden();

		await page.getByRole('button', { name: 'Toggle Sidebar' }).click();
		await expect(mobileSidebar).toBeVisible();
		await mobileSidebar.getByRole('link', { name: 'Dashboard' }).click();
		await expect(page).toHaveURL(/\/dashboard$/);
		await expect(mobileSidebar).toBeHidden();
	});

	test('demo workspace includes the map and interactive 3D starter routes', async () => {
		const page = await context.newPage();
		await page.goto('/map');
		await expect(page.getByRole('heading', { name: 'Map', exact: true })).toBeVisible();
		await expect(page.getByRole('region', { name: /Workspace map/i })).toBeVisible();
		await expect(page.getByRole('img', { name: /Berlin marker/i })).toBeVisible();
		await expect(page.getByRole('button', { name: /Zoom in/i })).toBeVisible();

		await page.goto('/threlte');
		await expect(page.getByRole('heading', { name: '3D scene', exact: true })).toBeVisible();
		await expect(page.getByRole('group', { name: /Scene mode/i })).toBeVisible();
		await page.getByRole('button', { name: /Stack/i }).click();
		await expect(page.getByRole('button', { name: /Stack/i })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
	});
});
