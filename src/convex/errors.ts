import { ConvexError, type Value } from 'convex/values';
import { z } from 'zod';

const rateLimitDataSchema = z.object({ code: z.literal('rate_limited'), message: z.string() });

/** A limit the caller hit. Callers show the message and respond with HTTP 429. */
export function rateLimitError(message: string) {
	return new ConvexError({ code: 'rate_limited', message } satisfies z.infer<
		typeof rateLimitDataSchema
	>);
}

/** The user-facing message of a rate-limit error, or undefined for any other ConvexError. */
export function getRateLimitMessage(error: ConvexError<Value>) {
	return rateLimitDataSchema.safeParse(error.data).data?.message;
}
