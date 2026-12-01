import { CHAT_MODEL, OPENROUTER_API_KEY, SITE_URL } from '$app/env/private';
import type { RequestHandler } from './$types';
import { api } from '#convex/_generated/api.js';
import { getRateLimitMessage } from '#convex/errors.ts';
import { ConvexError } from 'convex/values';
import { createConvexHttpClient } from '@mmailaender/convex-better-auth-svelte/sveltekit';
import { createOpenAI } from '@ai-sdk/openai';
import {
	convertToModelMessages,
	createUIMessageStreamResponse,
	isStepCount,
	safeValidateUIMessages,
	streamText,
	toUIMessageStream,
	tool
} from 'ai';
import { z } from 'zod';
import { APP_NAME } from '#lib/constants.js';
import { calculate } from '#lib/server/calculator.ts';

const MODEL_NAME = CHAT_MODEL ?? 'openrouter/free';
const MAX_CHAT_BODY_BYTES = 100_000;
const MAX_CHAT_MESSAGES = 50;

const openrouter = createOpenAI({
	name: 'openrouter',
	baseURL: 'https://openrouter.ai/api/v1',
	apiKey: OPENROUTER_API_KEY,
	headers: {
		'HTTP-Referer': SITE_URL ?? 'http://localhost:5173',
		'X-Title': APP_NAME
	}
});

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!OPENROUTER_API_KEY) {
		return new Response('OPENROUTER_API_KEY is not configured.', { status: 503 });
	}
	if (!locals.token) return new Response('Unauthorized.', { status: 401 });
	const declaredLength = Number(request.headers.get('content-length') ?? 0);
	if (declaredLength > MAX_CHAT_BODY_BYTES) {
		return new Response('Request body is too large.', { status: 413 });
	}

	const bodyText = await request.text();
	if (new TextEncoder().encode(bodyText).byteLength > MAX_CHAT_BODY_BYTES) {
		return new Response('Request body is too large.', { status: 413 });
	}
	const chatRequestSchema = z.object({
		messages: z.array(z.unknown()).min(1).max(MAX_CHAT_MESSAGES)
	});

	let body: z.infer<typeof chatRequestSchema>;
	try {
		const parsed = chatRequestSchema.safeParse(JSON.parse(bodyText));
		if (!parsed.success) return new Response('Invalid message list.', { status: 400 });
		body = parsed.data;
	} catch {
		return new Response('Invalid JSON body.', { status: 400 });
	}
	const validation = await safeValidateUIMessages({ messages: body.messages });
	if (!validation.success) return new Response('Invalid chat messages.', { status: 400 });
	const messages = validation.data;

	try {
		const client = createConvexHttpClient({ token: locals.token });
		await client.mutation(api.chat.consumeRequest, {});
	} catch (error) {
		const limitMessage = error instanceof ConvexError ? getRateLimitMessage(error) : undefined;
		if (limitMessage) return new Response(limitMessage, { status: 429 });
		return new Response('Unauthorized.', { status: 401 });
	}

	const result = streamText({
		model: openrouter.chat(MODEL_NAME),
		instructions:
			'You are a concise product-building assistant inside Product Plate, a SvelteKit SaaS starter. ' +
			'Answer in Markdown. Use fenced code blocks with language hints for code. ' +
			'Write math and equations in LaTeX: wrap inline math in single dollar signs ($\\dfrac{a}{b}$) and ' +
			'display/block math in double dollar signs ($$\\dfrac{128 \\times 7}{3} = 298.67$$). ' +
			'Use the calculator tool for arithmetic and show the result clearly, including the LaTeX form when useful.',
		messages: await convertToModelMessages(messages),
		maxOutputTokens: 800,
		stopWhen: isStepCount(4),
		tools: {
			calculator: tool({
				description: 'Evaluate a simple arithmetic expression.',
				inputSchema: z.object({
					expression: z
						.string()
						.describe(
							'A simple arithmetic expression using numbers, parentheses, +, -, *, /, %, and decimals.'
						)
				}),
				execute: async ({ expression }) => calculate(expression)
			})
		}
	});

	return createUIMessageStreamResponse({
		stream: toUIMessageStream({ stream: result.stream, originalMessages: messages })
	});
};
