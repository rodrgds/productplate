/** Evaluates `+ - * / %` arithmetic with parentheses and decimals. No identifiers, no `eval`. */
function evaluateExpression(expr: string): number {
	const pos = { i: 0 };

	function skipWhitespace() {
		while (pos.i < expr.length && expr[pos.i] === ' ') pos.i++;
	}

	function parseNumber(): number {
		const start = pos.i;
		if (pos.i < expr.length && expr[pos.i] === '-') pos.i++;
		while (pos.i < expr.length && /\d/.test(expr[pos.i])) pos.i++;
		if (pos.i < expr.length && expr[pos.i] === '.') {
			pos.i++;
			while (pos.i < expr.length && /\d/.test(expr[pos.i])) pos.i++;
		}
		return Number(expr.slice(start, pos.i));
	}

	function parseFactor(): number {
		skipWhitespace();
		let sign = 1;
		while (pos.i < expr.length && (expr[pos.i] === '+' || expr[pos.i] === '-')) {
			if (expr[pos.i] === '-') sign = -sign;
			pos.i++;
			skipWhitespace();
		}
		if (pos.i < expr.length && expr[pos.i] === '(') {
			pos.i++;
			const result = parseExpression();
			skipWhitespace();
			if (pos.i < expr.length && expr[pos.i] === ')') pos.i++;
			return sign * result;
		}
		return sign * parseNumber();
	}

	function parseTerm(): number {
		let result = parseFactor();
		skipWhitespace();
		while (pos.i < expr.length && /[*/%]/.test(expr[pos.i])) {
			const op = expr[pos.i++];
			const rhs = parseFactor();
			if (op === '*') result *= rhs;
			else if (op === '/') result /= rhs;
			else if (op === '%') result %= rhs;
			skipWhitespace();
		}
		return result;
	}

	function parseExpression(): number {
		let result = parseTerm();
		skipWhitespace();
		while (pos.i < expr.length && /[+-]/.test(expr[pos.i])) {
			const op = expr[pos.i++];
			const rhs = parseTerm();
			if (op === '+') result += rhs;
			else if (op === '-') result -= rhs;
			skipWhitespace();
		}
		return result;
	}

	return parseExpression();
}

type CalculatorResult =
	| { expression: string; result: number }
	| { expression: string; error: string };

export function calculate(expression: string): CalculatorResult {
	const sanitized = expression.replace(/\s/g, '');
	if (!/^[\d+\-*/%.()]+$/.test(sanitized) || sanitized.length > 200) {
		return { expression, error: 'Only simple arithmetic expressions are allowed.' };
	}
	const result = evaluateExpression(sanitized);
	if (!Number.isFinite(result)) {
		return { expression, error: 'The expression did not produce a finite number.' };
	}
	return { expression, result };
}
