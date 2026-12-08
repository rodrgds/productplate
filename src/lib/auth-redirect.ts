const defaultDestinations = new Set(['/', '/dashboard', '/onboarding']);
const baseOrigin = 'https://product-plate.invalid';

function hasControlCharacter(value: string): boolean {
	for (let index = 0; index < value.length; index += 1) {
		const code = value.charCodeAt(index);
		if (code <= 0x1f || code === 0x7f) return true;
	}
	return false;
}

/** Validates a post-auth destination so redirects stay on the same origin and never loop into /auth. */
export function sanitizeNextPath(next: string | null | undefined, fallback = '/dashboard'): string {
	if (
		!next ||
		next !== next.trim() ||
		!next.startsWith('/') ||
		next.includes('\\') ||
		hasControlCharacter(next)
	) {
		return fallback;
	}

	let parsed: URL;
	try {
		parsed = new URL(next, baseOrigin);
	} catch {
		return fallback;
	}

	if (parsed.origin !== baseOrigin || !parsed.pathname.startsWith('/')) {
		return fallback;
	}

	const normalizedPath = parsed.pathname.replace(/\/$/, '') || '/';
	if (normalizedPath === '/auth' || normalizedPath.startsWith('/auth/')) {
		return fallback;
	}

	return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/** Builds a sign-in redirect URL while preserving deep protected paths such as workspace invites. */
export function buildSignInRedirect(url: URL, signInPath: string): string {
	const normalizedPath = url.pathname.replace(/\/$/, '') || '/';
	const target = `${url.pathname}${url.search}`;
	if (defaultDestinations.has(normalizedPath) && !url.search) {
		return signInPath;
	}
	const safeTarget = sanitizeNextPath(target, '');
	if (!safeTarget) return signInPath;
	return `${signInPath}?next=${encodeURIComponent(safeTarget)}`;
}
