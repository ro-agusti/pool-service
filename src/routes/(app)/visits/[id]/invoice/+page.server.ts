import { error, redirect, fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { getXeroToken } from '$lib/server/xero';
import type { InvoiceLine, Tables } from '$lib/database';

export const load: PageServerLoad = async ({ locals, params, url }) => {
	const fromCustomer =
		url.searchParams.get('from') === 'customer' ? url.searchParams.get('customerId') : null;

	const { data: visit } = await admin
		.from('visits')
		.select(
			`
      id, scheduled_date, org_id,
      properties (
        id, address, suburb, state, postcode,
        customers ( id, name, email, phone, xero_contact_id )
      )
    `
		)
		.eq('id', params.id)
		.single();

	if (!visit) throw error(404, 'Visit not found');

	const { data: invoice } = await admin
		.from('invoices')
		.select('*')
		.eq('visit_id', params.id)
		.maybeSingle();

	// Check if Xero is connected for this org
	const { data: integration } = await admin
		.from('integrations')
		.select('tenant_id, tenant_name')
		.eq('org_id', locals.user!.org_id)
		.eq('provider', 'xero')
		.maybeSingle();

	// Invoice con snapshot completo
	if (invoice?.lines_snapshot && invoice?.org_snapshot) {
		const lines = invoice.lines_snapshot;
		const total = lines.reduce((sum, l) => sum + l.total, 0);
		return {
			visit,
			orgSettings: invoice.org_snapshot,
			invoice,
			lines,
			total,
			fromCustomer,
			xeroConnected: !!integration
		};
	}

	// Invoice viejo sin snapshot
	const { data: checklist } = await admin
		.from('visit_checklists')
		.select('tasks_completed, chemicals_added')
		.eq('visit_id', params.id)
		.maybeSingle();

	const { data: products } = await admin
		.from('products')
		.select('id, name, unit_price, unit, is_chemical')
		.eq('org_id', locals.user!.org_id);

	const orgSettings =
		invoice?.org_snapshot ??
		(await admin
			.from('org_settings')
			.select('*')
			.eq('org_id', locals.user!.org_id)
			.maybeSingle()
			.then((r) => r.data));

	const lines = buildInvoiceLines(checklist, products ?? []);
	const total = lines.reduce((sum, l) => sum + l.total, 0);

	return {
		visit,
		orgSettings,
		invoice: invoice ?? null,
		lines,
		total,
		fromCustomer,
		xeroConnected: !!integration
	};
};

// ── Helpers ───────────────────────────────────────────────────────────────────

/** The invoice page URL, keeping the "back to customer" link and adding `extra` params. */
function invoiceUrl(
	visitId: string,
	fromCustomer: FormDataEntryValue | null,
	extra: Record<string, string> = {}
): string {
	const params = new URLSearchParams(extra);
	if (typeof fromCustomer === 'string' && fromCustomer) {
		params.set('from', 'customer');
		params.set('customerId', fromCustomer);
	}
	const query = params.toString();
	return `/visits/${visitId}/invoice${query ? `?${query}` : ''}`;
}

/** Next invoice number for the org: one more than the highest so far. */
async function nextInvoiceNumber(orgId: string): Promise<number> {
	const { data } = await admin
		.from('invoices')
		.select('invoice_number')
		.eq('org_id', orgId)
		.order('invoice_number', { ascending: false })
		.limit(1)
		.maybeSingle();
	return (data?.invoice_number ?? 1000000) + 1;
}

/** Invoice lines from a checklist: one per completed service + one per chemical added. */
function buildInvoiceLines(
	checklist: Pick<Tables<'visit_checklists'>, 'tasks_completed' | 'chemicals_added'> | null,
	products: Pick<Tables<'products'>, 'id' | 'name' | 'unit' | 'unit_price'>[]
): InvoiceLine[] {
	const productMap = new Map(products.map((p) => [p.id, p]));

	const serviceLines = (checklist?.tasks_completed ?? []).flatMap((id): InvoiceLine[] => {
		const p = productMap.get(id);
		return p
			? [{ name: p.name, qty: 1, unit: p.unit, unit_price: p.unit_price, total: p.unit_price }]
			: [];
	});

	const chemicalLines = (checklist?.chemicals_added ?? [])
		.filter((c) => c.amount > 0)
		.map((c) => ({
			name: c.name,
			qty: c.amount,
			unit: c.unit,
			unit_price: c.unit_price ?? 0,
			total: c.amount * (c.unit_price ?? 0)
		}));

	return [...serviceLines, ...chemicalLines];
}

// ── Actions ───────────────────────────────────────────────────────────────────

export const actions: Actions = {
	create: async ({ params, locals, request }) => {
		const form = await request.formData();
		const back = invoiceUrl(params.id, form.get('fromCustomer'));

		const { data: existing } = await admin
			.from('invoices')
			.select('id')
			.eq('visit_id', params.id)
			.maybeSingle();
		if (existing) throw redirect(303, back);

		const { data: orgSettings } = await admin
			.from('org_settings')
			.select('*')
			.eq('org_id', locals.user!.org_id)
			.maybeSingle();

		const { data: checklist } = await admin
			.from('visit_checklists')
			.select('tasks_completed, chemicals_added')
			.eq('visit_id', params.id)
			.maybeSingle();

		const { data: products } = await admin
			.from('products')
			.select('id, name, unit_price, unit')
			.eq('org_id', locals.user!.org_id);

		const lines = buildInvoiceLines(checklist, products ?? []);

		// The count of invoices repeated numbers after a deletion. Take max + 1 and retry if
		// another invoice took the number first (needs a unique (org_id, invoice_number) index).
		let insertError: { code: string } | null = null;
		for (let attempt = 0; attempt < 3; attempt++) {
			({ error: insertError } = await admin.from('invoices').insert({
				org_id: locals.user!.org_id,
				visit_id: params.id,
				status: 'pending',
				invoice_number: await nextInvoiceNumber(locals.user!.org_id),
				org_snapshot: orgSettings ?? null,
				lines_snapshot: lines
			}));
			if (insertError?.code !== '23505') break;
		}
		if (insertError) return fail(500, { error: 'Could not create the invoice. Please try again.' });

		throw redirect(303, back);
	},

	markPaid: async ({ params, locals, request }) => {
		const form = await request.formData();
		const back = invoiceUrl(params.id, form.get('fromCustomer'));

		// Marcar como paid en ClearWave
		const { data: invoice } = await admin
			.from('invoices')
			.update({ status: 'paid', paid_at: new Date().toISOString() })
			.eq('visit_id', params.id)
			.select('id, xero_invoice_id')
			.single();

		// Si tiene xero_invoice_id, actualizar en Xero también
		if (invoice?.xero_invoice_id) {
			const auth = await getXeroToken(locals.user!.org_id);

			if (auth) {
				const res = await fetch(
					`https://api.xero.com/api.xro/2.0/Invoices/${invoice.xero_invoice_id}`,
					{
						method: 'POST',
						headers: {
							Authorization: `Bearer ${auth.token}`,
							'Xero-tenant-id': auth.tenantId,
							'Content-Type': 'application/json',
							Accept: 'application/json'
						},
						body: JSON.stringify({
							Invoices: [
								{
									InvoiceID: invoice.xero_invoice_id,
									Status: 'AUTHORISED'
								}
							]
						})
					}
				);
				const text = await res.text();
				console.log('Xero markPaid →', res.status, text.slice(0, 200));
			}
		}

		throw redirect(303, back);
	},

	syncXero: async ({ params, locals, request }) => {
		const form = await request.formData();
		const fromCustomer = form.get('fromCustomer');

		// 1. Get invoice + lines
		const { data: invoice } = await admin
			.from('invoices')
			.select('*')
			.eq('visit_id', params.id)
			.maybeSingle();

		if (!invoice) return fail(400, { xeroError: 'Invoice not saved yet' });
		if (invoice.xero_invoice_id) return fail(400, { xeroError: 'Already synced to Xero' });

		const lines = invoice.lines_snapshot ?? [];

		// 2. Get visit + customer
		const { data: visit } = await admin
			.from('visits')
			.select(`id, scheduled_date, org_id, properties(customers(id, name, email, xero_contact_id))`)
			.eq('id', params.id)
			.single();

		if (!visit) return fail(404, { xeroError: 'Visit not found' });

		const customer = visit.properties?.customers;

		// 3. Get valid Xero token
		const auth = await getXeroToken(locals.user!.org_id);
		if (!auth)
			return fail(400, { xeroError: 'Xero not connected. Go to Settings → Integrations.' });

		// Helper: xero fetch that always requests JSON
		const xeroGet = async (url: string) => {
			const res = await fetch(url, {
				headers: {
					Authorization: `Bearer ${auth.token}`,
					'Xero-tenant-id': auth.tenantId,
					Accept: 'application/json'
				}
			});
			const text = await res.text();
			try {
				return { ok: res.ok, data: JSON.parse(text) };
			} catch {
				console.error('Xero GET parse error:', text);
				return { ok: false, data: null };
			}
		};

		const xeroPost = async (url: string, body: unknown, method = 'PUT') => {
			const res = await fetch(url, {
				method,
				headers: {
					Authorization: `Bearer ${auth.token}`,
					'Xero-tenant-id': auth.tenantId,
					'Content-Type': 'application/json',
					Accept: 'application/json'
				},
				body: JSON.stringify(body)
			});
			const text = await res.text();
			console.log(`Xero ${method} ${url} →`, res.status, text);
			try {
				return { ok: res.ok, status: res.status, data: JSON.parse(text) };
			} catch {
				return { ok: false, status: res.status, data: null };
			}
		};

		// 4. Find or create contact
		let xeroContactId = customer?.xero_contact_id ?? null;

		if (!xeroContactId && customer) {
			// Search by email
			if (customer.email) {
				const { ok, data } = await xeroGet(
					`https://api.xero.com/api.xro/2.0/Contacts?where=EmailAddress%3D%3D%22${encodeURIComponent(customer.email)}%22`
				);
				if (ok && data?.Contacts?.length) xeroContactId = data.Contacts[0].ContactID;
			}

			// Search by name
			if (!xeroContactId) {
				const { ok, data } = await xeroGet(
					`https://api.xero.com/api.xro/2.0/Contacts?where=Name%3D%3D%22${encodeURIComponent(customer.name)}%22`
				);
				if (ok && data?.Contacts?.length) xeroContactId = data.Contacts[0].ContactID;
			}

			// Create if still not found
			if (!xeroContactId) {
				const { ok, data } = await xeroPost('https://api.xero.com/api.xro/2.0/Contacts', {
					Contacts: [{ Name: customer.name, EmailAddress: customer.email ?? undefined }]
				});
				if (ok) xeroContactId = data?.Contacts?.[0]?.ContactID ?? null;
			}

			if (xeroContactId) {
				await admin
					.from('customers')
					.update({ xero_contact_id: xeroContactId })
					.eq('id', customer.id);
			}
		}

		if (!xeroContactId) return fail(500, { xeroError: 'Could not find or create contact in Xero' });

		// 5. Create invoice in Xero
		const dueDate = new Date(visit.scheduled_date);
		dueDate.setDate(dueDate.getDate() + 14);
		const dueDateStr = dueDate.toISOString().split('T')[0];

		const {
			ok,
			status,
			data: invoiceData
		} = await xeroPost('https://api.xero.com/api.xro/2.0/Invoices', {
			Invoices: [
				{
					Type: 'ACCREC',
					InvoiceNumber: `CW-${invoice.invoice_number}`,
					Contact: { ContactID: xeroContactId },
					DueDate: dueDateStr,
					Status: 'DRAFT',
					//LineAmountTypes: 'EXCLUSIVE',
					LineItems: lines.map((l) => ({
						Description: l.name,
						Quantity: l.qty,
						UnitAmount: l.unit_price,
						TaxType: 'OUTPUT'
					}))
				}
			]
		});

		if (!ok) return fail(500, { xeroError: `Xero rejected the invoice (${status})` });

		const xeroInvoiceId = invoiceData?.Invoices?.[0]?.InvoiceID;
		if (!xeroInvoiceId) return fail(500, { xeroError: 'Xero did not return an invoice ID' });

		// 6. Save xero_invoice_id back to ClearWave
		await admin
			.from('invoices')
			.update({ xero_invoice_id: xeroInvoiceId, xero_synced_at: new Date().toISOString() })
			.eq('id', invoice.id);

		throw redirect(303, invoiceUrl(params.id, fromCustomer, { xeroSuccess: '1' }));
	}
};
