import { worksOnDay } from './availability';
import { kmBetween } from './geo';

export interface AutoAssignProperty {
	id: string;
	lat: number | null;
	lng: number | null;
	active_plan: { id: string; technician_id: string | null; preferred_day_of_week: number } | null;
}

export interface AutoAssignTechnician {
	id: string;
	name: string | null;
	lat: number | null;
	lng: number | null;
	working_days: number[] | null;
}

export interface Assignment {
	planId: string;
	propertyId: string;
	technicianId: string;
	currentTechId: string | null;
	distKm: number;
	reason: string;
}

export function isChange(a: Assignment): boolean {
	return a.currentTechId === null || a.technicianId !== a.currentTechId;
}

export function computeAssignments(
	properties: readonly AutoAssignProperty[],
	technicians: readonly AutoAssignTechnician[]
): Assignment[] {
	const techs = technicians.flatMap((t) =>
		t.lat != null && t.lng != null ? [{ ...t, lat: t.lat, lng: t.lng }] : []
	);
	if (techs.length === 0) return [];
	const techIds = new Set(techs.map((t) => t.id));

	const props = properties.flatMap((p) =>
		p.active_plan && p.lat != null && p.lng != null
			? [{ id: p.id, plan: p.active_plan, lat: p.lat, lng: p.lng }]
			: []
	);
	const eligibleFor = (dow: number) => techs.filter((t) => worksOnDay(t.working_days, dow));
	const sorted = [...props].sort(
		(a, b) =>
			eligibleFor(a.plan.preferred_day_of_week).length -
			eligibleFor(b.plan.preferred_day_of_week).length
	);

	const load: Record<string, number> = Object.fromEntries(techs.map((t) => [t.id, 0]));
	const result: Assignment[] = [];

	for (const prop of sorted) {
		const eligible = eligibleFor(prop.plan.preferred_day_of_week);
		if (eligible.length === 0) continue;

		const best = eligible
			.map((t) => ({ ...t, dist: kmBetween(prop.lat, prop.lng, t.lat, t.lng), load: load[t.id] }))
			.sort((a, b) => a.load - b.load || a.dist - b.dist)[0];
		load[best.id]++;

		const current = prop.plan.technician_id;
		result.push({
			planId: prop.plan.id,
			propertyId: prop.id,
			technicianId: best.id,
			currentTechId: current && techIds.has(current) ? current : null,
			distKm: Math.round(best.dist),
			reason: `${Math.round(best.dist)} km from ${best.name}'s home`
		});
	}
	return result;
}
