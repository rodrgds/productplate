import { ConvexError } from 'convex/values';

interface RateLimitErrorData {
	code: 'rate_limited';
	message: string;
}

/** A limit the caller hit. Callers show `data.message` and map it to HTTP 429. */
export function rateLimitError(message: string) {
	return new ConvexError<RateLimitErrorData>({ code: 'rate_limited', message });
}

export function isRateLimitError(error: unknown): error is ConvexError<RateLimitErrorData> {
	if (!(error instanceof ConvexError)) return false;
	const data: unknown = error.data;
	return (
		typeof data === 'object' && data !== null && 'code' in data && data.code === 'rate_limited'
	);
}
