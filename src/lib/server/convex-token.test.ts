import { describe, expect, it } from 'vitest';
import { isUsableJwt } from './convex-token';

function jwtExpiringAt(exp: number) {
	const encode = (json: string) => btoa(json).replaceAll('=', '');
	return `${encode('{"alg":"EdDSA"}')}.${encode(JSON.stringify({ exp, sub: 'user' }))}.signature`;
}

describe('isUsableJwt', () => {
	const now = Date.UTC(2026, 11, 1);
	const nowSeconds = now / 1000;

	it('accepts a token that stays valid past the safety margin', () => {
		expect(isUsableJwt(jwtExpiringAt(nowSeconds + 600), now)).toBe(true);
	});

	it('refreshes tokens that are expired or about to expire', () => {
		expect(isUsableJwt(jwtExpiringAt(nowSeconds - 1), now)).toBe(false);
		expect(isUsableJwt(jwtExpiringAt(nowSeconds + 30), now)).toBe(false);
	});

	it('rejects missing and malformed tokens', () => {
		expect(isUsableJwt(undefined, now)).toBe(false);
		expect(isUsableJwt('not-a-jwt', now)).toBe(false);
		expect(isUsableJwt('a.%%%.c', now)).toBe(false);
	});
});
