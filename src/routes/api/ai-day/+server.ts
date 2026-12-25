import Anthropic from '@anthropic-ai/sdk';
import { json } from '@sveltejs/kit';
import { ANTHROPIC_API_KEY } from '$env/static/private';
import type { RequestHandler } from './$types';
import type { AiDayRequest, AiDaySuggestion } from '$lib/types/ai';
import { createRateLimiter } from '$lib/server/rate-limit';

const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY });

/** Shown when the request is malformed or Claude gives no usable answer. */
const FALLBACK: AiDaySuggestion = {
	suggestion: 'Continue with your next scheduled visit.',
	reason: '',
	visitId: null,
	address: null,
	lat: null,
	lng: null
};

/** Each request is a paid Claude call: 10 per user every 10 minutes is plenty for a person. */
const limiter = createRateLimiter(10, 10 * 60_000);

/** Most stops a request may send; a day's route is far shorter. Keeps the prompt bounded. */
const MAX_STOPS = 60;

const nullable = (type: string) => ({ type: [type, 'null'] });

/** Structured output: the API guarantees the reply matches AiDaySuggestion. */
const SUGGESTION_SCHEMA = {
	type: 'object',
	properties: {
		suggestion: { type: 'string', description: 'The specific next action' },
		reason: { type: 'string', description: 'Brief explanation, 1-2 sentences' },
		visitId: nullable('string'),
		address: nullable('string'),
		lat: nullable('number'),
		lng: nullable('number')
	},
	required: ['suggestion', 'reason', 'visitId', 'address', 'lat', 'lng'],
	additionalProperties: false
};

export const POST: RequestHandler = async ({ request, locals }) => {
	if (!limiter.allow(locals.user!.id)) {
		return json({ error: 'Too many requests. Try again in a few minutes.' }, { status: 429 });
	}

	const body = (await request.json().catch(() => null)) as AiDayRequest | null;
	if (
		!body ||
		!Array.isArray(body.visits) ||
		!Array.isArray(body.backlog) ||
		body.visits.length + body.backlog.length > MAX_STOPS
	) {
		return json({ error: 'Invalid request' }, { status: 400 });
	}
	const { currentLat, currentLng, visits, backlog, currentTime } = body;

	const visitLines = visits
		.map(
			(v) =>
				`- [${v.id}] ${v.address}, ${v.suburb} (${v.status}) — ${v.customerName}${v.estimatedArrival ? ` · ETA ${v.estimatedArrival}` : ''}${v.lat ? ` [${v.lat},${v.lng}]` : ''}`
		)
		.join('\n');

	const backlogLines =
		backlog.length > 0
			? backlog
					.map(
						(v) =>
							`- [${v.id}] ${v.address}, ${v.suburb} — overdue ${v.daysOverdue} day(s) — ${v.customerName}${v.lat ? ` [${v.lat},${v.lng}]` : ''}`
					)
					.join('\n')
			: 'None';

	const prompt = `You are a field service optimizer for a pool cleaning technician in Australia.

Current time: ${currentTime}
Technician location: ${currentLat && currentLng ? `${currentLat}, ${currentLng}` : 'unknown'}

Today's visits:
${visitLines || 'None scheduled'}

Backlog (overdue visits):
${backlogLines}

Based on the current situation, suggest the single best next action for the technician.
Consider: current time, visit statuses, proximity to technician location, and overdue backlog urgency.
If there are overdue visits nearby, consider suggesting them if it makes sense geographically.
Set visitId, address, lat and lng to the visit you suggest, or null if the action isn't a visit.`;

	try {
		const response = await client.beta.messages.create({
			model: 'claude-sonnet-5-5',
			max_tokens: 4000,
			// A quick routing suggestion: low effort keeps it fast and cheap.
			output_config: {
				effort: 'low',
				format: { type: 'json_schema', schema: SUGGESTION_SCHEMA }
			},
			// If Claude declines on safety grounds, the API retries on a fallback model.
			betas: ['server-side-fallback-2026-07-01'],
			fallbacks: 'default',
			messages: [{ role: 'user', content: prompt }]
		});

		if (response.stop_reason !== 'end_turn') {
			console.error('AI day suggestion stopped early:', response.stop_reason);
			return json(FALLBACK);
		}
		const text = response.content.find((b) => b.type === 'text');
		return json(text ? (JSON.parse(text.text) as AiDaySuggestion) : FALLBACK);
	} catch (e) {
		if (e instanceof Anthropic.RateLimitError) {
			console.error('AI day suggestion rate limited');
		} else if (e instanceof Anthropic.APIError) {
			console.error(`AI day suggestion failed (${e.status}):`, e.message);
		} else {
			console.error('AI day suggestion failed:', e);
		}
		return json(FALLBACK);
	}
};
