import { describe, expect, it } from 'vitest';
import { buildSignInRedirect, sanitizeNextPath } from './auth-redirect';

describe('sanitizeNextPath', () => {
	it('preserves safe same-origin app paths with query strings', () => {
		expect(sanitizeNextPath('/invite/tok_123')).toBe('/invite/tok_123');
		expect(sanitizeNextPath('/settings?tab=email')).toBe('/settings?tab=email');
	});

	it('rejects external URLs, protocol-relative URLs, control chars, backslashes, and auth loops', () => {
		expect(sanitizeNextPath('https://evil.example/phish')).toBe('/dashboard');
		expect(sanitizeNextPath('//evil.example/phish')).toBe('/dashboard');
		expect(sanitizeNextPath('/\t/evil.example/phish')).toBe('/dashboard');
		expect(sanitizeNextPath('/\n/evil.example/phish')).toBe('/dashboard');
		expect(sanitizeNextPath('/\\evil.example')).toBe('/dashboard');
		expect(sanitizeNextPath('/auth/sign-in')).toBe('/dashboard');
		expect(sanitizeNextPath('/foo/../auth/sign-in')).toBe('/dashboard');
		expect(sanitizeNextPath('/auth/sign-up?next=/dashboard')).toBe('/dashboard');
		expect(sanitizeNextPath(' /dashboard')).toBe('/dashboard');
		expect(sanitizeNextPath(null)).toBe('/dashboard');
		expect(sanitizeNextPath('')).toBe('/dashboard');
	});
});

describe('buildSignInRedirect', () => {
	it('appends next for deep protected routes like invites', () => {
		const url = new URL('https://app.example/invite/abc123?from=email');
		expect(buildSignInRedirect(url, '/auth/sign-in')).toBe(
			'/auth/sign-in?next=%2Finvite%2Fabc123%3Ffrom%3Demail'
		);
	});

	it('omits next for default destinations', () => {
		expect(buildSignInRedirect(new URL('https://app.example/dashboard'), '/auth/sign-in')).toBe(
			'/auth/sign-in'
		);
		expect(buildSignInRedirect(new URL('https://app.example/onboarding'), '/auth/sign-in')).toBe(
			'/auth/sign-in'
		);
	});
});
