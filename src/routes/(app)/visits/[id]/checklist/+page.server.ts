import { redirect, error, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { todayISO } from '$lib/utils/dates';
import type { ChemicalAdded } from '$lib/database';

/** Parses a JSON form field that must hold an array; '' means empty. Null when malformed. */
function jsonArray(value: FormDataEntryValue | null): unknown[] | null {
	if (!value) return [];
	if (typeof value !== 'string') return null;
	try {
		const parsed: unknown = JSON.parse(value);
		return Array.isArray(parsed) ? parsed : null;
	} catch {
		return null;
	}
}

const isString = (v: unknown): v is string => typeof v === 'string';

/** A chemical line, or null when malformed. An empty price (sent as null) counts as 0. */
function toChemicalAdded(v: unknown): ChemicalAdded | null {
	if (typeof v !== 'object' || v === null) return null;
	const c = v as Record<string, unknown>;
	if (!isString(c.product_id) || !isString(c.name) || !isString(c.unit)) return null;
	if (typeof c.amount !== 'number') return null;
	if (c.unit_price !== null && typeof c.unit_price !== 'number') return null;
	return {
		product_id: c.product_id,
		name: c.name,
		unit: c.unit,
		unit_price: c.unit_price ?? 0,
		amount: c.amount
	};
}

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const fromRoute = url.searchParams.get('from') === 'route';

	const { data: visit } = await admin
		.from('visits')
		.select(
			'id, status, property_id, org_id, properties(id, address, suburb, pool_volume_litres, pool_type, customer_id, customers(name))'
		)
		.eq('id', params.id)
		.single();

	if (!visit) throw error(404, 'Visit not found');

	const { data: checklist } = await admin
		.from('visit_checklists')
		.select('*')
		.eq('visit_id', params.id)
		.maybeSingle();

	const { data: products } = await admin
		.from('products')
		.select('id, name, unit, unit_price, is_chemical')
		.eq('org_id', locals.user!.org_id)
		.eq('active', true)
		.order('sort_order');

	const { data: historyRaw } = await admin
		.from('visits')
		.select(
			`id, scheduled_date, visit_checklists ( ph, chlorine, alkalinity, stabiliser, salt, calcium_hardness )`
		)
		.eq('property_id', visit.property_id)
		.eq('org_id', locals.user!.org_id)
		.eq('status', 'completed')
		.neq('id', params.id)
		.lt('scheduled_date', todayISO())
		.order('scheduled_date', { ascending: false })
		.limit(3);

	const visitHistory = (historyRaw ?? [])
		.map((v) => ({
			...v,
			visit_checklists: v.visit_checklists ? [v.visit_checklists] : []
		}))
		.filter((v) => v.visit_checklists.length > 0)
		.reverse(); // chronological order for display
	const services = (products ?? []).filter((p) => !p.is_chemical);
	const chemicals = (products ?? []).filter((p) => p.is_chemical);

	return { visit, checklist: checklist ?? null, fromRoute, services, chemicals, visitHistory };
};

export const actions: Actions = {
	save: async ({ request, params, url, locals }) => {
		const fromRoute = url.searchParams.get('from') === 'route';
		const form = await request.formData();

		const ph = form.get('ph') ? Number(form.get('ph')) : null;
		const chlorine = form.get('chlorine') ? Number(form.get('chlorine')) : null;
		const alkalinity = form.get('alkalinity') ? Number(form.get('alkalinity')) : null;
		const stabiliser = form.get('stabiliser') ? Number(form.get('stabiliser')) : null;
		const salt = form.get('salt') ? Number(form.get('salt')) : null;
		const calcium_hardness = form.get('calcium_hardness')
			? Number(form.get('calcium_hardness'))
			: null;
		const notes = form.get('notes') as string | null;
		const photos = jsonArray(form.get('photos'));
		const tasks_completed = jsonArray(form.get('tasks_completed'));
		const chemicalsRaw = jsonArray(form.get('chemicals_added'));
		const chemicals_added = chemicalsRaw?.map(toChemicalAdded);
		if (
			!photos?.every(isString) ||
			!tasks_completed?.every(isString) ||
			!chemicals_added?.every((c): c is ChemicalAdded => c !== null)
		) {
			return fail(400, { error: 'The checklist data was invalid. Please reload and try again.' });
		}

		const { error: saveError } = await admin.from('visit_checklists').upsert(
			{
				visit_id: params.id,
				// params.id is verified to belong to the user's org in hooks.server.ts
				org_id: locals.user!.org_id,
				ph,
				chlorine,
				alkalinity,
				stabiliser,
				salt,
				calcium_hardness,
				tasks_completed,
				chemicals_added,
				photos,
				notes,
				completed_at: new Date().toISOString()
			},
			{ onConflict: 'visit_id' }
		);
		if (saveError) return fail(500, { error: 'Could not save the checklist. Please try again.' });

		throw redirect(303, `/visits/${params.id}${fromRoute ? '?from=route' : ''}`);
	}
};
