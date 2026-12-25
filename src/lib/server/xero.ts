import { XERO_CLIENT_ID, XERO_CLIENT_SECRET } from '$env/static/private';
import { supabaseAdmin } from './supabase-admin';

/** Cookie holding the OAuth `state` from /api/xero/connect until Xero redirects to the callback. */
export const XERO_STATE_COOKIE = 'xero_oauth_state';

export interface XeroAuth {
	token: string;
	tenantId: string;
}

/**
 * Returns a valid Xero access token for the org, refreshing it (and saving the
 * new tokens) when it expires within 60s. Returns null if Xero isn't connected
 * or the refresh fails.
 */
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

	// Xero rotates the refresh token: the old one stops working after a short grace period, so
	// losing the new one disconnects the integration. Retry the save once before giving up.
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

/** The fields read from Xero's GET /Contacts response. */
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
	/** The mobile number, if Xero has one. */
	phone: string | null;
}

/**
 * The org's Xero contacts marked as customers. Null when Xero isn't connected or the request
 * fails. Slow (one request to Xero), so call it on demand, not in a page load.
 */
export async function fetchXeroCustomers(orgId: string): Promise<XeroCustomerContact[] | null> {
	const auth = await getXeroToken(orgId);
	if (!auth) return null;

	try {
		const res = await fetch(
			'https://api.xero.com/api.xro/2.0/Contacts?where=IsCustomer%3D%3Dtrue&summaryOnly=false',
			{
				headers: {
					Authorization: `Bearer ${auth.token}`,
					'Xero-tenant-id': auth.tenantId,
					Accept: 'application/json'
				}
			}
		);
		if (!res.ok) {
			console.error('Xero contacts request failed:', res.status);
			return null;
		}
		const data = (await res.json()) as { Contacts?: XeroContactPayload[] };
		return (data.Contacts ?? []).map((c) => ({
			xeroId: c.ContactID,
			name: c.Name,
			email: c.EmailAddress || null,
			phone: c.Phones?.find((p) => p.PhoneType === 'MOBILE')?.PhoneNumber || null
		}));
	} catch (e) {
		console.error('Xero contacts request failed:', e);
		return null;
	}
}
