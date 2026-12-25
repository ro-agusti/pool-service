import { XERO_CLIENT_ID, XERO_CLIENT_SECRET } from '$env/static/private';
import { supabaseAdmin } from './supabase-admin';

export const XERO_STATE_COOKIE = 'xero_oauth_state';

export interface XeroAuth {
	token: string;
	tenantId: string;
}

export async function getXeroToken(orgId: string): Promise<XeroAuth | null> {
	const { data } = await supabaseAdmin
		.from('integrations')
		.select('tenant_id, access_token, refresh_token, token_expires_at')
		.eq('org_id', orgId)
		.eq('provider', 'xero')
		.maybeSingle();

	if (!data?.access_token || !data.refresh_token || !data.tenant_id || !data.token_expires_at) {
		return null;
	}

	const needsRefresh = new Date(data.token_expires_at).getTime() < Date.now() + 60_000;
	if (!needsRefresh) return { token: data.access_token, tenantId: data.tenant_id };

	const res = await fetch('https://identity.xero.com/connect/token', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/x-www-form-urlencoded',
			Authorization: `Basic ${btoa(`${XERO_CLIENT_ID}:${XERO_CLIENT_SECRET}`)}`
		},
		body: new URLSearchParams({
			grant_type: 'refresh_token',
			refresh_token: data.refresh_token
		})
	});

	if (!res.ok) return null;

	const tokens = (await res.json()) as {
		access_token: string;
		refresh_token: string;
		expires_in: number;
	};

	const save = () =>
		supabaseAdmin
			.from('integrations')
			.update({
				access_token: tokens.access_token,
				refresh_token: tokens.refresh_token,
				token_expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString()
			})
			.eq('org_id', orgId)
			.eq('provider', 'xero');
	const { error: saveError } = (await save()).error ? await save() : { error: null };
	if (saveError) {
		console.error(
			'Could not save refreshed Xero tokens; reconnect may be needed',
			orgId,
			saveError
		);
	}

	return { token: tokens.access_token, tenantId: data.tenant_id };
}

interface XeroContactPayload {
	ContactID: string;
	Name: string;
	EmailAddress?: string;
	Phones?: { PhoneType: string; PhoneNumber?: string }[];
}

export interface XeroCustomerContact {
	xeroId: string;
	name: string;
	email: string | null;
	phone: string | null;
}

export async function fetchXeroCustomers(orgId: string): Promise<XeroCustomerContact[] | null> {
	const auth = await getXeroToken(orgId);
	if (!auth) return null;

	const { ok, data } = await xeroRequest<{ Contacts?: XeroContactPayload[] }>(
		auth,
		'/Contacts?where=IsCustomer%3D%3Dtrue&summaryOnly=false'
	);
	if (!ok) return null;
	return (data?.Contacts ?? []).map((c) => ({
		xeroId: c.ContactID,
		name: c.Name,
		email: c.EmailAddress || null,
		phone: c.Phones?.find((p) => p.PhoneType === 'MOBILE')?.PhoneNumber || null
	}));
}

const XERO_API = 'https://api.xero.com/api.xro/2.0';

export interface XeroResponse<T> {
	ok: boolean;
	status: number;
	data: T | null;
}

export async function xeroRequest<T>(
	auth: XeroAuth,
	path: string,
	options: { method?: 'GET' | 'PUT' | 'POST'; body?: unknown } = {}
): Promise<XeroResponse<T>> {
	const method = options.method ?? 'GET';
	try {
		const res = await fetch(`${XERO_API}${path}`, {
			method,
			headers: {
				Authorization: `Bearer ${auth.token}`,
				'Xero-tenant-id': auth.tenantId,
				Accept: 'application/json',
				...(options.body === undefined ? {} : { 'Content-Type': 'application/json' })
			},
			body: options.body === undefined ? undefined : JSON.stringify(options.body)
		});
		const text = await res.text();
		if (!res.ok) console.error(`Xero ${method} ${path.split('?')[0]} →`, res.status, text);
		try {
			return { ok: res.ok, status: res.status, data: JSON.parse(text) as T };
		} catch {
			return { ok: false, status: res.status, data: null };
		}
	} catch (e) {
		console.error(`Xero ${method} ${path.split('?')[0]} failed:`, e);
		return { ok: false, status: 0, data: null };
	}
}

function whereString(value: string): string {
	return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

export async function findOrCreateXeroContact(
	auth: XeroAuth,
	customer: { name: string; email: string | null }
): Promise<string | null> {
	type Contacts = { Contacts?: { ContactID: string }[] };
	const filters = [
		customer.email ? `EmailAddress==${whereString(customer.email)}` : null,
		`Name==${whereString(customer.name)}`
	];
	for (const filter of filters) {
		if (!filter) continue;
		const { ok, data } = await xeroRequest<Contacts>(
			auth,
			`/Contacts?where=${encodeURIComponent(filter)}`
		);
		const id = ok ? data?.Contacts?.[0]?.ContactID : undefined;
		if (id) return id;
	}

	const { ok, data } = await xeroRequest<Contacts>(auth, '/Contacts', {
		method: 'PUT',
		body: { Contacts: [{ Name: customer.name, EmailAddress: customer.email ?? undefined }] }
	});
	return (ok && data?.Contacts?.[0]?.ContactID) || null;
}
