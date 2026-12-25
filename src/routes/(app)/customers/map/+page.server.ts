// src/routes/(app)/customers/map/+page.server.ts
import type { PageServerLoad, Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { allBelongToOrg, belongsToOrg } from '$lib/server/guards';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { reassignPlan } from '$lib/server/visits';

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

	const technicianMap = Object.fromEntries((technicians ?? []).map((t) => [t.id, t.name]));

	const propertiesWithPlan = (properties ?? []).map((p) => {
		const activePlan = (p.service_plans ?? []).find((sp) => sp.active) ?? null;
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
		technicians: technicians ?? []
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

		if (!(await reassignPlan(locals.user!, planId, technicianId))) {
			return fail(404, { error: 'Plan not found' });
		}
	},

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

		// Plans outside the org are skipped (reassignPlan returns false).
		for (const rec of assignments) {
			await reassignPlan(locals.user!, rec.planId, rec.technicianId, 'Auto-assigned zone');
		}
	}
};
