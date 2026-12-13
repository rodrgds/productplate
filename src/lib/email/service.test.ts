import { describe, expect, it, vi } from 'vitest';
import {
	deliverProductEmail,
	renderProductEmail,
	resolveProductEmailProvider,
	type ProductEmailTemplate
} from './service';

const templates: ProductEmailTemplate[] = [
	'verify-email',
	'password-reset',
	'email-change-approval',
	'welcome',
	'workspace-invite',
	'waitlist-confirmation',
	'subscription-status'
];

describe('product email service', () => {
	it('escapes user values in rendered email', () => {
		const html = renderProductEmail({
			template: 'waitlist-confirmation',
			productName: 'Launch <List>',
			actionUrl: 'https://example.com/unsubscribe?token=signed',
			recipientName: 'Ada <script>'
		});
		expect(html).toContain('Launch &lt;List&gt;');
		expect(html).toContain('Ada &lt;script&gt;');
		expect(html).toContain('Unsubscribe');
	});

	it.each(templates)('matches the %s HTML snapshot', (template) => {
		expect(
			renderProductEmail({
				template,
				productName: 'Launch List',
				recipientName: 'Ada',
				actionUrl: 'https://example.com/action',
				workspaceName: 'Founders',
				status: 'active'
			})
		).toMatchSnapshot();
	});

	it('stays in preview mode without a Resend key', async () => {
		const fetcher = vi.fn();
		const result = await deliverProductEmail(
			{
				to: 'ada@example.com',
				subject: 'Welcome',
				html: '<p>Welcome</p>'
			},
			{ apiKey: undefined, from: 'Launch List <hello@example.com>', fetcher }
		);
		expect(result.status).toBe('preview');
		expect(fetcher).not.toHaveBeenCalled();
	});

	it('resolves Sequenzy only when Resend is unset and preserves Resend as default', () => {
		expect(
			resolveProductEmailProvider({
				resendApiKey: undefined,
				sequenzyApiKey: 'seq_live_test'
			})
		).toEqual({ provider: 'sequenzy', apiKey: 'seq_live_test' });
		expect(
			resolveProductEmailProvider({
				resendApiKey: 're_live_test',
				sequenzyApiKey: 'seq_live_test'
			})
		).toEqual({ provider: 'resend', apiKey: 're_live_test' });
	});

	it('delivers via Sequenzy when provider is sequenzy', async () => {
		const fetcher = vi.fn<typeof fetch>(
			async () =>
				new Response(JSON.stringify({ success: true, emailSendId: 'send_77' }), {
					status: 200,
					headers: { 'Content-Type': 'application/json' }
				})
		);

		const result = await deliverProductEmail(
			{
				to: 'ada@example.com',
				subject: 'Welcome',
				html: '<p>Welcome</p>',
				replyTo: 'support@example.com'
			},
			{
				provider: 'sequenzy',
				apiKey: 'seq_live_test',
				from: 'Launch List <hello@example.com>',
				fetcher
			}
		);

		expect(result).toMatchObject({ status: 'sent', providerId: 'send_77' });
		expect(fetcher).toHaveBeenCalledWith(
			'https://api.sequenzy.com/api/v1/transactional/send',
			expect.objectContaining({
				method: 'POST',
				headers: expect.objectContaining({ Authorization: 'Bearer seq_live_test' })
			})
		);
	});
});
