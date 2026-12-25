// src/routes/(app)/customers/+page.server.ts
import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { fetchXeroCustomers } from '$lib/server/xero';

// ── Load ──────────────────────────────────────────────────────────────────────

/** Xero contact ids already linked to a customer of the org (regardless of any search). */
async function linkedXeroIds(orgId: string): Promise<Set<string>> {
	const { data } = await admin
		.from('customers')
		.select('xero_contact_id')
		.eq('org_id', orgId)
		.not('xero_contact_id', 'is', null);
	return new Set((data ?? []).flatMap((c) => (c.xero_contact_id ? [c.xero_contact_id] : [])));
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const search = url.searchParams.get('search') ?? '';
	const isAdmin = locals.user?.role === 'admin';

	if (!isAdmin) {
		// Technicians only see customers they have visits for
		const { data: visits } = await locals.supabase
			.from('visits')
			.select('properties(customer_id)')
			.eq('technician_id', locals.user!.id);
		const customerIds = [
			...new Set((visits ?? []).map((v) => v.properties?.customer_id).filter(Boolean))
		];
		if (customerIds.length === 0) return { customers: [], search, xeroConnected: false };
		let query = locals.supabase
			.from('customers')
			.select('id, name, email, phone, created_at, xero_contact_id')
			.in('id', customerIds)
			.order('name');
		if (search) query = query.ilike('name', `%${search}%`);
		const { data } = await query;
		return { customers: data ?? [], search, xeroConnected: false };
	}

	let customersQuery = locals.supabase
		.from('customers')
		.select('id, name, email, phone, created_at, xero_contact_id')
		.order('name');
	if (search) customersQuery = customersQuery.ilike('name', `%${search}%`);

	// Xero itself is only asked on demand (checkXero): calling it here made every load and
	// every search keystroke wait for Xero.
	const [{ data: customers }, { data: integration }] = await Promise.all([
		customersQuery,
		admin
			.from('integrations')
			.select('id')
			.eq('org_id', locals.user!.org_id)
			.eq('provider', 'xero')
			.maybeSingle()
	]);

	return { customers: customers ?? [], search, xeroConnected: !!integration };
};

// ── Actions ───────────────────────────────────────────────────────────────────

export const actions: Actions = {
	/** Lists Xero customer contacts not yet linked to a ClearWave customer (max 50). */
	checkXero: async ({ locals }) => {
		const contacts = await fetchXeroCustomers(locals.user!.org_id);
		if (!contacts) {
			return fail(502, { xeroError: 'Could not reach Xero. Check Settings → Integrations.' });
		}
		const linked = await linkedXeroIds(locals.user!.org_id);
		return { newXeroContacts: contacts.filter((c) => !linked.has(c.xeroId)).slice(0, 50) };
	},

	importXeroContacts: async ({ locals, request }) => {
		if (locals.user?.role !== 'admin') return fail(403, { error: 'Forbidden' });

		const form = await request.formData();
		const selected = form.getAll('contactIds') as string[];
		const namesRaw = form.get('contactNames') as string;
		const emailsRaw = form.get('contactEmails') as string;
		const phonesRaw = form.get('contactPhones') as string;

		if (!selected.length) return fail(400, { error: 'No contacts selected' });

		const names = JSON.parse(namesRaw) as Record<string, string>;
		const emails = JSON.parse(emailsRaw) as Record<string, string | null>;
		const phones = JSON.parse(phonesRaw) as Record<string, string | null>;

		// Skip contacts linked since the page loaded (or submitted twice).
		const linked = await linkedXeroIds(locals.user!.org_id);
		const rows = [...new Set(selected)]
			.filter((id) => !linked.has(id))
			.map((xeroId) => ({
				org_id: locals.user!.org_id,
				name: names[xeroId] ?? 'Unknown',
				email: emails[xeroId] ?? null,
				phone: phones[xeroId] ?? null,
				xero_contact_id: xeroId
			}));

		if (rows.length > 0) {
			// org-scope-ok: every row carries locals.user.org_id (built above)
			const { error } = await admin.from('customers').insert(rows);
			if (error) return fail(500, { error: 'Could not import contacts' });
		}

		return { imported: rows.length };
	}
};
