// src/routes/api/xero/connect/+server.ts
import { redirect } from '@sveltejs/kit';
import { XERO_CLIENT_ID, XERO_REDIRECT_URI } from '$env/static/private';
import type { RequestHandler } from './$types';
import { XERO_STATE_COOKIE } from '$lib/server/xero';

const XERO_SCOPES = [
	'openid',
	'profile',
	'email',
	'offline_access',
	'accounting.contacts',
	'accounting.contacts.read',
	'accounting.invoices',
	'accounting.invoices.read'
].join(' ');

export const GET: RequestHandler = async ({ locals, cookies }) => {
	if (!locals.user || locals.user.role !== 'admin') {
		throw redirect(303, '/settings');
	}

	// A random, single-use state tied to this browser. The org id was predictable, so anyone
	// could craft a callback link that connected the admin's org to their own Xero account.
	const state = crypto.randomUUID();
	cookies.set(XERO_STATE_COOKIE, state, {
		path: '/api/xero',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge: 600
	});

	const params = new URLSearchParams({
		response_type: 'code',
		client_id: XERO_CLIENT_ID,
		redirect_uri: XERO_REDIRECT_URI,
		scope: XERO_SCOPES,
		state
	});

	throw redirect(303, `https://login.xero.com/identity/connect/authorize?${params}`);
};
