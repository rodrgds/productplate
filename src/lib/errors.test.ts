import { ConvexError } from 'convex/values';
import { describe, expect, it } from 'vitest';
import { getErrorMessage } from './errors.ts';

describe('getErrorMessage', () => {
	it('returns string ConvexError data', () => {
		expect(getErrorMessage(new ConvexError('Only owners can do that.'), 'Fallback')).toBe(
			'Only owners can do that.'
		);
	});

	it('returns the message field of object ConvexError data', () => {
		const error = new ConvexError({ code: 'limit', message: 'Seat limit reached.' });
		expect(getErrorMessage(error, 'Fallback')).toBe('Seat limit reached.');
	});

	it('strips the Convex request prefix from server errors', () => {
		const error = new Error(
			'[CONVEX M(organizations:removeMember)] [Request ID: 1a2b3c] Server Error Uncaught Error: You cannot remove the owner.\n    at handler (../src/convex/organizations.ts:10:5)\n\n  Called by client'
		);
		expect(getErrorMessage(error, 'Fallback')).toBe('You cannot remove the owner.');
	});

	it('leaves ordinary error messages alone', () => {
		expect(getErrorMessage(new Error('Network down'), 'Fallback')).toBe('Network down');
	});

	it('uses the fallback for unknown or empty values', () => {
		expect(getErrorMessage(undefined, 'Fallback')).toBe('Fallback');
		expect(getErrorMessage(new Error('  '), 'Fallback')).toBe('Fallback');
		expect(getErrorMessage(new ConvexError({ code: 1 }), 'Fallback')).toBe('Fallback');
	});
});
