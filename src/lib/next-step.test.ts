import { describe, expect, it } from 'vitest';
import { NEARBY_KM, nextStep, type NextStepOverdue, type NextStepStop } from './next-step';

// About 1.1 km per 0.01° of latitude.
const at = (lat: number) => ({ lat, lng: 151 });
const stop = (visitId: string, status: string, lat: number): NextStepStop => ({
	visitId,
	status,
	customerName: visitId,
	address: `${visitId} St`,
	...at(lat)
});
const overdue = (visitId: string, daysOverdue: number, lat: number): NextStepOverdue => ({
	visitId,
	daysOverdue,
	customerName: visitId,
	address: `${visitId} St`,
	...at(lat)
});
const origin = at(-33.8);

describe('nextStep', () => {
	it('finishes a visit in progress first', () => {
		const s = nextStep({
			origin,
			stops: [stop('a', 'in_progress', -33.81), stop('b', 'pending', -33.82)],
			overdue: [overdue('x', 5, -33.8)]
		});
		expect([s.kind, s.visitId]).toEqual(['finish', 'a']);
	});

	it('goes to the next pending stop in route order', () => {
		const s = nextStep({
			origin,
			stops: [
				stop('a', 'completed', -33.81),
				stop('b', 'pending', -33.9),
				stop('c', 'pending', -33.81)
			],
			overdue: []
		});
		expect([s.kind, s.visitId]).toEqual(['next', 'b']);
		expect(s.reason).toBe('Next stop on your route, 10.0 km away.');
	});

	it('takes a nearby overdue visit that is closer than the next stop', () => {
		const s = nextStep({
			origin,
			stops: [stop('b', 'pending', -33.85)],
			overdue: [overdue('x', 3, -33.81)]
		});
		expect([s.kind, s.visitId]).toEqual(['overdue', 'x']);
		expect(s.reason).toBe('Overdue 3 days and 1.1 km away, closer than your next stop (5.6 km).');
	});

	it(`ignores an overdue visit ${NEARBY_KM} km or more away`, () => {
		const s = nextStep({
			origin,
			stops: [stop('b', 'pending', -33.9)],
			overdue: [overdue('x', 10, -33.82)]
		});
		expect(s.visitId).toBe('b');
	});

	it('ignores a nearby overdue visit farther than the next stop', () => {
		const s = nextStep({
			origin,
			stops: [stop('b', 'pending', -33.805)],
			overdue: [overdue('x', 10, -33.81)]
		});
		expect(s.visitId).toBe('b');
	});

	it('picks the most overdue of several nearby ones', () => {
		const s = nextStep({
			origin,
			stops: [stop('b', 'pending', -33.9)],
			overdue: [overdue('x', 1, -33.801), overdue('y', 4, -33.81)]
		});
		expect(s.visitId).toBe('y');
	});

	it('measures from the last completed stop, not the origin', () => {
		const s = nextStep({
			origin,
			stops: [stop('a', 'completed', -33.9), stop('b', 'pending', -33.95)],
			overdue: [overdue('x', 2, -33.905), overdue('far', 9, -33.8)]
		});
		expect(s.visitId).toBe('x');
	});

	it('suggests the closest overdue visit when no stops are left', () => {
		const s = nextStep({
			origin,
			stops: [stop('a', 'completed', -33.8), stop('b', 'skipped', -33.9)],
			overdue: [overdue('far', 9, -33.95), overdue('near', 1, -33.82)]
		});
		expect([s.kind, s.visitId]).toEqual(['overdue', 'near']);
	});

	it('suggests the most overdue visit when there is no position', () => {
		const s = nextStep({
			origin: null,
			stops: [],
			overdue: [overdue('x', 1, -33.82), overdue('y', 6, -33.95)]
		});
		expect(s.visitId).toBe('y');
	});

	it('says the day is done when nothing is left', () => {
		const s = nextStep({ origin, stops: [stop('a', 'completed', -33.8)], overdue: [] });
		expect(s).toMatchObject({ kind: 'done', visitId: null, lat: null });
	});
});
