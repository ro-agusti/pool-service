// src/routes/(app)/customers/[id]/properties/[propertyId]/plans/[planId]/edit/+page.server.ts
import { redirect, fail, error } from '@sveltejs/kit';
import { belongsToOrg } from '$lib/server/guards';
import type { Actions, PageServerLoad } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { generatePlanVisits } from '$lib/server/visits';
import { todayISO } from '$lib/utils/dates';
import { kmBetween } from '$lib/utils/geo';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { data: plan } = await locals.supabase
		.from('service_plans')
		.select('*')
		.eq('id', params.planId)
		.single();

	if (!plan) throw error(404, 'Plan not found');

	const { data: property } = await locals.supabase
		.from('properties')
		.select('id, address, lat, lng, org_id, customers(id, name)')
		.eq('id', params.propertyId)
		.single();

	const { data: rawTechs } = await admin
		.from('users')
		.select('id, name, lat, lng, address, working_days')
		.eq('org_id', locals.user!.org_id)
		.eq('active', true)
		.order('name');

	const technicians = (rawTechs ?? [])
		.map((t) => {
			let distanceKm: number | null = null;
			if (property?.lat && property?.lng && t.lat && t.lng) {
				distanceKm = Math.round(kmBetween(property.lat, property.lng, t.lat, t.lng));
			}
			return { ...t, distanceKm };
		})
		.sort((a, b) => {
			if (a.distanceKm === null) return 1;
			if (b.distanceKm === null) return -1;
			return a.distanceKm - b.distanceKm;
		});

	return { plan, property, customer: property?.customers, technicians };
};

export const actions: Actions = {
	// params.planId / params.propertyId are verified to belong to the user's org in hooks.server.ts
	update: async ({ request, params, locals }) => {
		const orgId = locals.user!.org_id;
		const form = await request.formData();
		const recurrence = form.get('recurrence') as string;
		const preferred_day_of_week = Number(form.get('preferred_day_of_week'));
		const preferred_time = form.get('preferred_time') as string;
		const technician_id = form.get('technician_id') as string;
		const active = form.get('active') === 'true';
		const notes = form.get('notes') as string | null;
		const pool_equipment = {
			pump: (form.get('pump') as string) || null,
			filter: (form.get('filter') as string) || null,
			chlorinator: (form.get('chlorinator') as string) || null
		};

		if (!(await belongsToOrg('users', technician_id, orgId))) {
			return fail(400, { error: 'Invalid technician' });
		}

		// The plan must belong to the property in the URL: hooks only check each id against the
		// org, and the visits below are generated for this property.
		const { data: plan, error: err } = await admin
			.from('service_plans')
			.update({
				recurrence,
				preferred_day_of_week,
				preferred_time,
				active,
				notes,
				pool_equipment,
				technician_id
			})
			.eq('id', params.planId)
			.eq('property_id', params.propertyId)
			.eq('org_id', orgId)
			.select('property_id, start_date')
			.maybeSingle();

		if (err) return fail(400, { error: err.message });
		if (!plan) error(404, 'Plan not found');

		const { error: deleteError } = await admin
			.from('visits')
			.delete()
			.eq('service_plan_id', params.planId)
			.eq('status', 'pending')
			.gte('scheduled_date', todayISO());
		if (deleteError) return fail(500, { error: 'Could not regenerate the visits.' });

		if (active) {
			await generatePlanVisits({
				planId: params.planId,
				propertyId: plan.property_id,
				orgId,
				technicianId: technician_id,
				recurrence,
				dayOfWeek: preferred_day_of_week,
				time: preferred_time,
				startDate: plan.start_date
			});
		}

		throw redirect(303, `/customers/${params.id}/properties/${params.propertyId}`);
	},

	delete: async ({ params, locals }) => {
		const { data: plan } = await admin
			.from('service_plans')
			.select('id')
			.eq('id', params.planId)
			.eq('property_id', params.propertyId)
			.eq('org_id', locals.user!.org_id)
			.maybeSingle();
		if (!plan) error(404, 'Plan not found');

		const { error: visitsError } = await admin
			.from('visits')
			.delete()
			.eq('service_plan_id', params.planId)
			.eq('status', 'pending')
			.gte('scheduled_date', todayISO());
		if (visitsError) return fail(500, { error: 'Could not delete the plan.' });

		const { error: planError } = await admin
			.from('service_plans')
			.delete()
			.eq('id', params.planId)
			.eq('org_id', locals.user!.org_id);
		if (planError) return fail(500, { error: 'Could not delete the plan.' });

		throw redirect(303, `/customers/${params.id}/properties/${params.propertyId}`);
	}
};
