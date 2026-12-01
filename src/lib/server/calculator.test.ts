import { describe, expect, it } from 'vitest';
import { calculate } from './calculator';

describe('calculate', () => {
	it('follows operator precedence, parentheses, and unary minus', () => {
		expect(calculate('2 + 3 * 4')).toEqual({ expression: '2 + 3 * 4', result: 14 });
		expect(calculate('(2 + 3) * -4')).toMatchObject({ result: -20 });
		expect(calculate('10 % 4 + 0.5')).toMatchObject({ result: 2.5 });
	});

	it('rejects anything that is not plain arithmetic', () => {
		expect(calculate('Math.PI')).toHaveProperty('error');
		expect(calculate('1'.repeat(201))).toHaveProperty('error');
	});

	it('reports non-finite results instead of returning them', () => {
		expect(calculate('1 / 0')).toHaveProperty('error');
	});
});
