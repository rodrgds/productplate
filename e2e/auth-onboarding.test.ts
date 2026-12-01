import { expect, test } from '@playwright/test';

test('email signup and later sign-in reach the protected dashboard', async ({ page, context }) => {
	test.skip(
		Boolean(process.env.PLAYWRIGHT_BASE_URL),
		'Creates a permanent account. Deployed builds prove auth through the disposable demo.'
	);
	const stamp = Date.now();
	const email = `productplate-e2e-${stamp}@example.com`;

	await page.goto('/auth/sign-up');
	await page.getByLabel('Name').fill('Product Plate E2E');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill('ProductPlate123!');
	await Promise.all([
		page.waitForResponse((response) => response.url().includes('/api/auth/sign-up/email')),
		page.getByRole('button', { name: /create account/i }).click()
	]);

	await page.waitForURL('**/onboarding');
	await expect(page.getByRole('heading', { name: /set up your workspace/i })).toBeVisible();

	await page.getByLabel(/display name/i).fill('Product Plate E2E');
	await page.getByLabel(/workspace/i).fill('Launch Workspace');
	await page.getByLabel(/what are you building/i).fill('Founder');
	await page.getByLabel(/short bio/i).fill('Building a focused SaaS launch with Product Plate.');
	await page.getByRole('button', { name: /finish onboarding/i }).click();

	await page.waitForURL('**/dashboard');
	await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Welcome, Product Plate E2E' })).toBeVisible();
	await expect(page.getByText('Product workbench')).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Live setup' })).toBeVisible();

	await context.clearCookies();
	await page.goto('/auth/sign-in');
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill('ProductPlate123!');
	await page.getByRole('button', { name: /^sign in$/i }).click();

	await page.waitForURL('**/dashboard');
	await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

	await page.goto('/onboarding');
	await page.waitForURL('**/dashboard');
	await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
});

test.describe('before scripts load', () => {
	test.use({ javaScriptEnabled: false });

	test('submitting sign-up keeps the password out of the URL', async ({ page }) => {
		await page.goto('/auth/sign-up');
		await page.getByLabel('Name').fill('Early Visitor');
		await page.getByLabel('Email').fill('early-visitor@example.com');
		await page.getByLabel('Password').fill('typed-before-hydration');
		await page.getByLabel('Password').press('Enter');

		expect(page.url()).not.toContain('typed-before-hydration');
	});

	test('submitting a password reset keeps the reset token', async ({ page }) => {
		await page.goto('/auth/reset-password?token=reset-token');
		await page.getByLabel('New password', { exact: true }).fill('typed-before-hydration');
		await page.getByLabel('Confirm new password').fill('typed-before-hydration');
		await page.getByLabel('Confirm new password').press('Enter');

		expect(new URL(page.url()).searchParams.get('token')).toBe('reset-token');
	});
});
