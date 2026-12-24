import { describe, expect, it, vi } from 'vitest';
import {
	createDemoAccountCredentials,
	DEMO_ACCOUNT_EMAIL,
	isDemoAccountEmail
} from './demo-account.js';
import { deliverProductEmail } from './email/service';

describe('demo account helpers', () => {
	it('creates recognized disposable demo credentials', () => {
		const account = createDemoAccountCredentials('A1-B2-C3');

		expect(account).toEqual({
			name: 'Product Plate Demo',
			email: 'demo-a1-b2-c3@productplate.dev',
			password: 'productplate-demo-access-a1-b2-c3'
		});
		expect(isDemoAccountEmail(account.email)).toBe(true);
	});

	it('recognizes the legacy shared demo email but rejects normal users', () => {
		expect(isDemoAccountEmail(DEMO_ACCOUNT_EMAIL)).toBe(true);
		expect(isDemoAccountEmail('founder@example.com')).toBe(false);
		expect(isDemoAccountEmail(null)).toBe(false);
	});

	it('never receives email, because its address does not exist', async () => {
		const fetcher = vi.fn(async () => Response.json({ id: 'sent' }));
		const config = { apiKey: 're_test', from: 'Launch List <hello@example.com>', fetcher };
		const message = { subject: 'Verify your email', html: '<p>Verify</p>' };

		const demo = await deliverProductEmail(
			{ ...message, to: createDemoAccountCredentials().email },
			config
		);
		expect(demo.status).toBe('preview');
		expect(fetcher).not.toHaveBeenCalled();

		const person = await deliverProductEmail({ ...message, to: 'ada@example.com' }, config);
		expect(person.status).toBe('sent');
	});
});
