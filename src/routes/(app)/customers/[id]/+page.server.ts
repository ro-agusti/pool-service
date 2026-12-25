import { error, fail, redirect } from '@sveltejs/kit';
import type { QueryData } from '@supabase/supabase-js';
import type { Actions, PageServerLoad } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';

export const load: PageServerLoad = async ({ locals, params }) => {
	const { data: customer } = await locals.supabase
		.from('customers')
		.select('*')
		.eq('id', params.id)
		.single();

	if (!customer) throw error(404, 'Customer not found');

	const isAdmin = locals.user?.role === 'admin';

	const propertiesQuery = locals.supabase
		.from('properties')
		.select(
			'id, address, suburb, state, postcode, pool_type, pool_volume_litres, service_plans(id, active, recurrence, preferred_day_of_week, technician_id)'
		)
		.eq('customer_id', params.id)
		.order('address');
	let properties: QueryData<typeof propertiesQuery> = [];

	if (isAdmin) {
		const { data } = await propertiesQuery;
		properties = data ?? [];
	} else {
		const { data: visits } = await locals.supabase
			.from('visits')
			.select('property_id')
			.eq('technician_id', locals.user!.id);
		const propertyIds = [...new Set((visits ?? []).map((v) => v.property_id).filter(Boolean))];
		if (propertyIds.length > 0) {
			const { data } = await propertiesQuery.in('id', propertyIds);
			properties = data ?? [];
		}
	}

	// Get technician names for active plans
	const activeTechIds = [
		...new Set(
			properties
				.flatMap((p) =>
					(p.service_plans ?? []).filter((sp) => sp.active).map((sp) => sp.technician_id)
				)
				.filter(Boolean)
		)
	];
	let techMap: Record<string, string | null> = {};
	if (activeTechIds.length > 0) {
		const { data: techs } = await admin
			.from('users')
			.select('id, name')
			.in('id', activeTechIds as string[]);
		techMap = Object.fromEntries((techs ?? []).map((t) => [t.id, t.name]));
	}

	const propertiesWithPlan = properties.map((p) => {
		const activePlan = (p.service_plans ?? []).find((sp) => sp.active) ?? null;
		return {
			...p,
			active_plan: activePlan
				? { ...activePlan, technician_name: techMap[activePlan.technician_id] ?? null }
				: null,
			service_plans: undefined
		};
	});

	// Invoices for all properties of this customer
	const propertyIds = propertiesWithPlan.map((p) => p.id);
	const { data: invoices } =
		propertyIds.length > 0
			? await admin
					.from('invoices')
					.select(
						`
          id, invoice_number, status, due_date, paid_at,
          visits!inner ( id, scheduled_date, property_id,
            properties ( address, suburb )
          )
        `
					)
					.eq('org_id', locals.user!.org_id)
					.in('visits.property_id', propertyIds)
					.order('id', { ascending: false })
			: { data: [] };

	return { customer, properties: propertiesWithPlan, invoices: invoices ?? [] };
};

export const actions: Actions = {
	deleteProperty: async ({ request, params, locals }) => {
		const form = await request.formData();
		const propertyId = form.get('propertyId') as string;
		const { error: deleteError } = await admin
			.from('properties')
			.delete()
			.eq('id', propertyId)
			.eq('customer_id', params.id)
			.eq('org_id', locals.user!.org_id);
		if (deleteError) {
			return fail(409, {
				error: 'Could not delete the property. It may still have visits or service plans.'
			});
		}
	},
	deleteCustomer: async ({ params, locals }) => {
		const { error: deleteError } = await admin
			.from('customers')
			.delete()
			.eq('id', params.id)
			.eq('org_id', locals.user!.org_id);
		if (deleteError) {
			return fail(409, {
				error: 'Could not delete the customer. Their properties may still have visits or plans.'
			});
		}
		throw redirect(303, '/customers');
	}
};
