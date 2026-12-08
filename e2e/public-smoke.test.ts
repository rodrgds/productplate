import { expect, test } from '@playwright/test';

test('public starter routes render with truthful navigation', async ({ page }) => {
	await page.goto('/');

	await expect(page).toHaveTitle(/Product Plate/);
	await expect(
		page.getByRole('heading', { name: /SvelteKit starter, ready to become your product/i })
	).toBeVisible();
	await expect(page.getByRole('link', { name: /Open live demo/i }).first()).toHaveAttribute(
		'href',
		'/auth/demo'
	);

	await page.goto('/docs');
	await expect(page.getByRole('heading', { name: /Build from a working product/i })).toBeVisible();
});

test('public routes have no horizontal overflow on a phone viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });

	for (const path of ['/', '/theme-builder', '/docs', '/auth/demo']) {
		await page.goto(path);
		const hasHorizontalOverflow = await page.evaluate(
			() => document.documentElement.scrollWidth > document.documentElement.clientWidth
		);
		expect(hasHorizontalOverflow, `${path} should fit the viewport`).toBe(false);
	}
});

test('mobile landing navigation opens above the sticky header', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');

	const sheetTitle = page.locator('[data-slot="sheet-title"]');
	// A click before hydration does nothing, so retry until the sheet opens.
	await expect(async () => {
		await page.getByRole('button', { name: /open navigation/i }).click();
		await expect(sheetTitle).toHaveText('Product Plate', { timeout: 1_000 });
	}).toPass({ timeout: 15_000 });
	await expect(page.getByRole('link', { name: /Theme Builder/i }).last()).toBeVisible();

	await expect
		.poll(() =>
			sheetTitle.evaluate((node) => {
				const rect = node.getBoundingClientRect();
				const topmost = document.elementFromPoint(
					rect.left + rect.width / 2,
					rect.top + rect.height / 2
				);
				return topmost === node || node.contains(topmost);
			})
		)
		.toBe(true);
});

test('theme builder restyles the site only after opting in, and the header resets it', async ({
	page
}) => {
	const root = page.locator('html');
	const sitePreview = page.getByRole('switch', { name: 'Preview on the whole site' });

	await page.goto('/theme-builder');
	await expect(sitePreview).toBeEnabled();
	await expect(root).not.toHaveAttribute('data-product-plate-preset');

	await sitePreview.click();
	await expect(root).toHaveAttribute('data-product-plate-preset', /^p/);

	await page.goto('/');
	await expect(root).toHaveAttribute('data-product-plate-preset', /^p/);
	await page.getByRole('button', { name: 'Reset site theme' }).click();
	await expect(root).not.toHaveAttribute('data-product-plate-preset');
	await expect(page.getByText('Previewing theme')).toHaveCount(0);
});

test('waitlist controls remain touch-sized and aligned on a phone viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');

	const email = page.getByLabel('Email address');
	const submit = page.getByRole('button', { name: 'Get release notes' });
	await expect(email).toBeVisible();
	await expect(submit).toBeVisible();

	const emailBox = await email.boundingBox();
	const submitBox = await submit.boundingBox();
	expect(emailBox?.height).toBeGreaterThanOrEqual(44);
	expect(submitBox?.height).toBeGreaterThanOrEqual(44);
	expect(Math.abs((emailBox?.width ?? 0) - (submitBox?.width ?? 0))).toBeLessThanOrEqual(1);
});

test('authentication inputs remain touch-sized on a phone viewport', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/auth/sign-up');

	for (const label of ['Name', 'Email', 'Password']) {
		const field = page.getByLabel(label, { exact: true });
		await expect(field).toBeVisible();
		expect(
			(await field.boundingBox())?.height,
			`${label} should be touch-sized`
		).toBeGreaterThanOrEqual(44);
	}
});

test('protected profile routes redirect signed-out visitors before backend access', async ({
	page
}) => {
	await page.goto('/profile/not-a-real-user');
	await expect(page).toHaveURL(/\/auth\/sign-in(?:\?next=%2Fprofile%2Fnot-a-real-user)?$/);
});
