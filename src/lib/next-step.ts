// "What should I do next?" on the route page: picks the technician's next action from the day's
// stops and overdue visits with fixed rules. Pure logic, no UI.

import { kmBetween } from '$lib/utils/geo';

/** An overdue visit this close to the technician (km) may jump ahead of the next stop. */
export const NEARBY_KM = 2;

interface Place {
	visitId: string;
	customerName: string | null;
	address: string | null;
	lat: number | null;
	lng: number | null;
}

/** A stop of today's route, in route order. */
export interface NextStepStop extends Place {
	status: string;
}

export interface NextStepOverdue extends Place {
	daysOverdue: number;
}

export interface NextStep {
	kind: 'finish' | 'overdue' | 'next' | 'done';
	/** The action, e.g. "Head to Smith at 12 Beach Rd". */
	title: string;
	/** Why this action, in one sentence. */
	reason: string;
	visitId: string | null;
	address: string | null;
	lat: number | null;
	lng: number | null;
}

type Point = { lat: number; lng: number };

function pointOf(p: { lat: number | null; lng: number | null } | null | undefined): Point | null {
	return p && p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng } : null;
}

function km(from: Point | null, to: Place): number | null {
	const target = pointOf(to);
	return from && target ? kmBetween(from.lat, from.lng, target.lat, target.lng) : null;
}

const kmLabel = (d: number) => `${d.toFixed(1)} km`;
const daysLabel = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
const placeLabel = (p: Place) =>
	[p.customerName, p.address].filter(Boolean).join(' at ') || 'the visit';

function step(kind: NextStep['kind'], title: string, reason: string, place?: Place): NextStep {
	return {
		kind,
		title,
		reason,
		visitId: place?.visitId ?? null,
		address: place?.address ?? null,
		lat: place?.lat ?? null,
		lng: place?.lng ?? null
	};
}

/**
 * The next action, by these rules in order:
 * 1. A visit in progress: finish it.
 * 2. An overdue visit within NEARBY_KM and closer than the next stop: go there (most overdue
 *    first, then closest).
 * 3. The next pending stop in route order.
 * 4. No stops left: the closest overdue visit (the most overdue without a position), or done.
 *
 * The technician is taken to be at the last completed stop, or at `origin` before any.
 */
export function nextStep(input: {
	origin: { lat: number; lng: number } | null;
	stops: NextStepStop[];
	overdue: NextStepOverdue[];
}): NextStep {
	const { stops, overdue } = input;

	const current = stops.find((s) => s.status === 'in_progress');
	if (current) {
		return step(
			'finish',
			`Finish the visit: ${placeLabel(current)}`,
			'It is still in progress.',
			current
		);
	}

	const lastDone = stops.findLast((s) => s.status === 'completed' && pointOf(s));
	const here = pointOf(lastDone) ?? pointOf(input.origin);

	const withDistance = overdue.map((v) => ({ visit: v, km: km(here, v) }));
	const byUrgency = (
		a: { visit: NextStepOverdue; km: number | null },
		b: { visit: NextStepOverdue; km: number | null }
	) => b.visit.daysOverdue - a.visit.daysOverdue || (a.km ?? Infinity) - (b.km ?? Infinity);

	const next = stops.find((s) => s.status === 'pending');
	if (next) {
		const nextKm = km(here, next);
		const detour = withDistance
			.filter((o) => o.km != null && o.km < NEARBY_KM && (nextKm == null || o.km < nextKm))
			.sort(byUrgency)[0];
		if (detour) {
			const closer = nextKm == null ? '' : `, closer than your next stop (${kmLabel(nextKm)})`;
			return step(
				'overdue',
				`Head to ${placeLabel(detour.visit)}`,
				`Overdue ${daysLabel(detour.visit.daysOverdue)} and ${kmLabel(detour.km!)} away${closer}.`,
				detour.visit
			);
		}
		return step(
			'next',
			`Head to ${placeLabel(next)}`,
			nextKm == null
				? 'Next stop on your route.'
				: `Next stop on your route, ${kmLabel(nextKm)} away.`,
			next
		);
	}

	if (withDistance.length > 0) {
		const pick = here
			? [...withDistance].sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity))[0]
			: [...withDistance].sort(byUrgency)[0];
		const away = pick.km == null ? '' : `, ${kmLabel(pick.km)} away`;
		return step(
			'overdue',
			`Head to ${placeLabel(pick.visit)}`,
			`No stops left today. Overdue ${daysLabel(pick.visit.daysOverdue)}${away}.`,
			pick.visit
		);
	}

	return step('done', "You're done for the day", 'Every stop on your route is finished.');
}
