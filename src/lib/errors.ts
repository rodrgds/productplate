import { ConvexError } from 'convex/values';
import { z } from 'zod';

/** Any value a `catch` clause can receive. */
export type Thrown = NonNullable<unknown> | null | undefined;

const convexErrorDataSchema = z.union([
	z.string().trim().min(1),
	z.object({ message: z.string().trim().min(1) }).transform((data) => data.message)
]);

const CONVEX_PREFIX = /^\s*\[CONVEX [^\]]*\]\s*(?:\[Request ID: [^\]]*\]\s*)?(?:Server Error\s*)?/;
const UNCAUGHT_PREFIX = /^\s*Uncaught \w*Error:\s*/;
const CALL_SITE = /\n\s*at [\s\S]*$/;
const TRAILER = /\n\s*Called by client\s*$/;

function cleanServerMessage(message: string): string {
	return message
		.replace(CONVEX_PREFIX, '')
		.replace(UNCAUGHT_PREFIX, '')
		.replace(CALL_SITE, '')
		.replace(TRAILER, '')
		.trim();
}

/** Returns text that is safe to show to a person, without Convex request metadata. */
export function getErrorMessage(error: Thrown, fallback: string): string {
	if (error instanceof ConvexError) {
		const parsed = convexErrorDataSchema.safeParse(error.data);
		return parsed.success ? parsed.data : fallback;
	}
	if (error instanceof Error) return cleanServerMessage(error.message) || fallback;
	return fallback;
}
