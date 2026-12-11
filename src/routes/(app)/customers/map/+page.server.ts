// src/routes/(app)/customers/map/+page.server.ts
import type { PageServerLoad, Actions } from './$types';
import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public';
import { fail, redirect } from '@sveltejs/kit';
import { allBelongToOrg, belongsToOrg } from '$lib/server/guards';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { generatePlanVisits } from '$lib/server/visits';
import { todayISO } from '$lib/utils/dates';

// ─── Haversine distance in km ─────────────────────────────────────────────────
function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
	const R = 6371;
	const dLat = ((lat2 - lat1) * Math.PI) / 180;
	const dLng = ((lng2 - lng1) * Math.PI) / 180;
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
	return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Auto-assign algorithm ────────────────────────────────────────────────────
// For each property with an active plan:
// 1. Find eligible technicians (work on the plan's preferred_day_of_week)
// 2. Sort by distance to property
// 3. Assign to the closest tech who is under the load cap
// Returns array of { planId, propertyId, technicianId, reason }
function autoAssign(
	properties: any[],
	technicians: any[]
): Array<{
	planId: string;
	propertyId: string;
	technicianId: string;
	currentTechId: string;
	reason: string;
}> {
	const activeTechs = technicians.filter((t: any) => t.lat && t.lng);
	if (activeTechs.length === 0) return [];

	const activeIds = new Set(activeTechs.map((t: any) => t.id));
	const propertiesWithPlan = properties.filter((p: any) => p.active_plan && p.lat && p.lng);
	const loadCap = Math.ceil(propertiesWithPlan.length / activeTechs.length)
	const loadMap: Record<string, number> = Object.fromEntries(
		activeTechs.map((t: any) => [t.id, 0])
	);

	const assignments: any[] = [];

	// Hardest to assign first (fewest eligible techs)
	const sorted = [...propertiesWithPlan].sort((a: any, b: any) => {
		const dowA = a.active_plan.preferred_day_of_week;
		const dowB = b.active_plan.preferred_day_of_week;
		const eligA = activeTechs.filter((t: any) =>
			(t.working_days ?? [1, 2, 3, 4, 5]).includes(dowA)
		).length;
		const eligB = activeTechs.filter((t: any) =>
			(t.working_days ?? [1, 2, 3, 4, 5]).includes(dowB)
		).length;
		return eligA - eligB;
	});

	for (const prop of sorted) {
		const dow = prop.active_plan.preferred_day_of_week;
		const currentTechId = prop.active_plan.technician_id ?? null;

		const eligible = activeTechs.filter((t: any) =>
			(t.working_days ?? [1, 2, 3, 4, 5]).includes(dow)
		);

		if (eligible.length === 0) continue;

		const ranked = eligible
			.map((t: any) => ({
				...t,
				dist: haversine(prop.lat, prop.lng, t.lat, t.lng),
				load: loadMap[t.id] ?? 0
			}))
			.sort((a: any, b: any) => {
				// Primary: least loaded first
				if (a.load !== b.load) return a.load - b.load;
				// Secondary: closest
				return a.dist - b.dist;
			});

		const best = ranked[0];
		loadMap[best.id] = (loadMap[best.id] ?? 0) + 1;

		assignments.push({
			planId: prop.active_plan.id,
			propertyId: prop.id,
			technicianId: best.id,
			// Si el técnico actual no está en el pool activo, marcar como null para forzar el cambio
			currentTechId: activeIds.has(currentTechId) ? currentTechId : null,
			distKm: Math.round(best.dist),
			reason: `${Math.round(best.dist)} km from ${best.name}'s home`
		});
	}

	return assignments;
}

// ─── Load ─────────────────────────────────────────────────────────────────────
export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user?.role !== 'admin') throw redirect(303, '/customers');

	const org_id = locals.user!.org_id;

	const { data: properties } = await admin
		.from('properties')
		.select(
			`
      id, address, suburb, lat, lng,
      customers ( id, name ),
      service_plans (
        id, technician_id, recurrence, active,
        preferred_day_of_week, preferred_time, start_date
      )
    `
		)
		.eq('org_id', org_id)
		.not('lat', 'is', null)
		.not('lng', 'is', null);

	const { data: technicians } = await admin
		.from('users')
		.select('id, name, lat, lng, working_days')
		.eq('org_id', org_id)
		.eq('active', true)
		.order('name');

	const technicianMap = Object.fromEntries((technicians ?? []).map((t: any) => [t.id, t.name]));

	const propertiesWithPlan = (properties ?? []).map((p: any) => {
		const activePlan = (p.service_plans ?? []).find((sp: any) => sp.active) ?? null;
		return {
			...p,
			active_plan: activePlan,
			technician_id: activePlan?.technician_id ?? null,
			technician_name: activePlan
				? (technicianMap[activePlan.technician_id] ?? 'Unassigned')
				: null,
			service_plans: undefined
		};
	});

	return {
		properties: propertiesWithPlan,
		technicians: technicians ?? [],
		googleMapsKey: PUBLIC_GOOGLE_MAPS_KEY
	};
};

// ─── Actions ──────────────────────────────────────────────────────────────────
export const actions: Actions = {
	reassignTechnician: async ({ request, locals }) => {
		const form = await request.formData();
		const planId = form.get('planId') as string;
		const technicianId = form.get('technicianId') as string;

		const orgId = locals.user!.org_id;
		if (!(await belongsToOrg('users', technicianId, orgId))) {
			return fail(400, { error: 'Invalid technician' });
		}

		const { data: plan } = await admin
			.from('service_plans')
			.select('*')
			.eq('id', planId)
			.eq('org_id', orgId)
			.single();
		if (!plan) return fail(404, { error: 'Plan not found' });

		await admin.from('service_plans').update({ technician_id: technicianId }).eq('id', planId);

		const todayStr = todayISO();
		await admin
			.from('visits')
			.delete()
			.eq('service_plan_id', planId)
			.eq('status', 'pending')
			.gte('scheduled_date', todayStr);

		await generatePlanVisits({
			planId,
			propertyId: plan.property_id,
			orgId,
			technicianId,
			recurrence: plan.recurrence,
			dayOfWeek: plan.preferred_day_of_week,
			time: plan.preferred_time,
			startDate: plan.start_date
		});
	},

// 	computeAutoAssign: async ({ request }) => {
//   const form = await request.formData()
//   const propertiesRaw  = JSON.parse(form.get('properties') as string)
//   const techniciansRaw = JSON.parse(form.get('technicians') as string)

//   console.log('Technicians received:', techniciansRaw.map((t: any) => ({ name: t.name, lat: t.lat, lng: t.lng })))
//   console.log('Total properties:', propertiesRaw.length)

//   const assignments = autoAssign(propertiesRaw, techniciansRaw)
  
//   // ← AGREGAR ACÁ
//   console.log('Matias assignments:', assignments
//     .filter((a: any) => a.technicianId === '6de9e18a-0a0e-474b-89c5-2f1867e42c71')
//     .map((a: any) => ({ currentTechId: a.currentTechId, technicianId: a.technicianId, same: a.currentTechId === a.technicianId }))
//   )

//   console.log('Assignments:', assignments.map((a: any) => ({ tech: a.technicianId, prop: a.propertyId })))

//   return { assignments }
// },

	applyAutoAssign: async ({ request, locals }) => {
		const form = await request.formData();
		const assignments = JSON.parse(form.get('assignments') as string) as {
			planId: string;
			propertyId: string;
			technicianId: string;
		}[];

		const orgId = locals.user!.org_id;
		const techIds = assignments.map((a) => a.technicianId);
		if (assignments.length && !(await allBelongToOrg('users', techIds, orgId))) {
			return fail(400, { error: 'Invalid technician' });
		}

		const todayStr = todayISO();

		for (const rec of assignments) {
			const { data: plan } = await admin
				.from('service_plans')
				.select('*')
				.eq('id', rec.planId)
				.eq('org_id', orgId)
				.single();
			if (!plan) continue;

			await admin
				.from('service_plans')
				.update({ technician_id: rec.technicianId })
				.eq('id', rec.planId);
			await admin
				.from('visits')
				.delete()
				.eq('service_plan_id', rec.planId)
				.eq('status', 'pending')
				.gte('scheduled_date', todayStr);

			await generatePlanVisits({
				planId: rec.planId,
				propertyId: plan.property_id,
				orgId,
				technicianId: rec.technicianId,
				recurrence: plan.recurrence,
				dayOfWeek: plan.preferred_day_of_week,
				time: plan.preferred_time,
				startDate: plan.start_date
			});
		}
	}
};
