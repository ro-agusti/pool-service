import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { updateVisit } from '$lib/server/visits';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const fromRoute = url.searchParams.get('from') === 'route';
	const fromCustomer =
		url.searchParams.get('from') === 'customer' ? url.searchParams.get('propertyId') : null;

	// Everything that only needs the visit id runs in parallel.
	const [{ data: visit }, { data: checklist }, { data: products }, { data: invoice }] =
		await Promise.all([
			locals.supabase
				.from('visits')
				.select(
					`
      *,
      service_plans ( recurrence, preferred_day_of_week, pool_equipment ),
      properties (
        id, address, suburb, state, postcode, notes,
        pool_type, pool_volume_litres,
        customers ( id, name, phone, email )
      )
    `
				)
				.eq('id', params.id)
				.single(),
			// Full checklist for the current visit (not just id)
			locals.supabase.from('visit_checklists').select('*').eq('visit_id', params.id).maybeSingle(),
			// Products catalog to resolve task names from UUIDs
			locals.supabase
				.from('products')
				.select('id, name')
				.eq('org_id', locals.user!.org_id)
				.eq('active', true),
			locals.supabase.from('invoices').select('id, status').eq('visit_id', params.id).maybeSingle()
		]);

	if (!visit) throw error(404, 'Visit not found');

	// The property's last 3 completed visits before this one, newest first. The first is the
	// "last visit" banner; their readings feed the trend chart. (Two queries before.)
	const { data: previous } = await locals.supabase
		.from('visits')
		.select(
			'id, scheduled_date, scheduled_time, visit_checklists ( ph, chlorine, alkalinity, stabiliser, salt, calcium_hardness )'
		)
		.eq('property_id', visit.property_id)
		.eq('status', 'completed')
		.lt('scheduled_date', visit.scheduled_date)
		.order('scheduled_date', { ascending: false })
		.limit(3);

	const lastVisit = previous?.[0]
		? {
				id: previous[0].id,
				scheduled_date: previous[0].scheduled_date,
				scheduled_time: previous[0].scheduled_time
			}
		: null;

	// Trend history only for a completed visit with a checklist. Supabase returns
	// visit_checklists as an object (1-to-1), not an array: normalize it.
	const visitHistory =
		visit.status === 'completed' && checklist
			? (previous ?? [])
					.map(({ id, scheduled_date, visit_checklists }) => ({
						id,
						scheduled_date,
						visit_checklists: visit_checklists ? [visit_checklists] : []
					}))
					.filter((v) => v.visit_checklists.length > 0)
			: [];

	// Build a name lookup map from products
	const productMap = Object.fromEntries((products ?? []).map((p) => [p.id, p.name]));

	return {
		visit,
		checklist: checklist ?? null,
		lastVisit,
		visitHistory,
		productMap,
		user: locals.user,
		fromRoute,
		fromCustomer,
		hasChecklist: !!checklist,
		existingInvoice: invoice ?? null
	};
};

export const actions: Actions = {
	complete: async ({ params, locals, url }) => {
		const fromRoute = url.searchParams.get('from') === 'route';
		if (!(await updateVisit(locals.user!, params.id, { status: 'completed' })))
			error(404, 'Visit not found');
		throw redirect(303, fromRoute ? `/visits/${params.id}?from=route` : `/visits`);
	},

	skip: async ({ request, params, locals, url }) => {
		const fromRoute = url.searchParams.get('from') === 'route';
		const form = await request.formData();
		const skipReason = form.get('skipReason') as string;
		const updated = await updateVisit(
			locals.user!,
			params.id,
			{ status: 'skipped', skipReason },
			skipReason
		);
		if (!updated) error(404, 'Visit not found');
		throw redirect(303, fromRoute ? `/route` : `/visits`);
	}
};
