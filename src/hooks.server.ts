import { createClient } from '$lib/supabase/server';
import { supabaseAdmin } from '$lib/server/supabase-admin';
import { routeParamsBelongToOrg, visitAssignedTo } from '$lib/server/guards';
import { error, json, redirect, type Handle, type RequestEvent } from '@sveltejs/kit';

const ADMIN_ONLY = [
	'/(app)/settings',
	'/(app)/customers/new',
	'/(app)/customers/map',
	'/(app)/customers/[id]/edit',
	'/(app)/customers/[id]/properties/new',
	'/(app)/customers/[id]/properties/[propertyId]/edit',
	'/(app)/customers/[id]/properties/[propertyId]/plans',
	'/(app)/route/overview',
	'/api/xero'
];

const ADMIN_ONLY_ACTIONS: Record<string, string[]> = {
	'/(app)/customers': ['checkXero', 'importXeroContacts'],
	'/(app)/customers/[id]': ['deleteProperty', 'deleteCustomer'],
	'/(app)/visits': ['rescheduleVisit']
};

function actionName(event: RequestEvent): string | null {
	if (event.request.method !== 'POST') return null;
	for (const key of event.url.searchParams.keys()) {
		if (key.startsWith('/')) return key.slice(1);
	}
	return 'default';
}

function isApi(event: RequestEvent) {
	return event.route.id?.startsWith('/api') ?? false;
}

function requiresAuth(event: RequestEvent) {
	const id = event.route.id;
	return !!id && (id.startsWith('/(app)') || id.startsWith('/api'));
}

function isAdminOnly(event: RequestEvent) {
	const id = event.route.id;
	if (!id) return false;
	if (ADMIN_ONLY.some((prefix) => id === prefix || id.startsWith(prefix + '/'))) return true;
	const action = actionName(event);
	return !!action && (ADMIN_ONLY_ACTIONS[id]?.includes(action) ?? false);
}

export const handle: Handle = async ({ event, resolve }) => {
	if (event.url.pathname === '/reset-password') {
		event.locals.supabase = createClient(event.cookies);
		event.locals.user = null;
		return resolve(event);
	}

	const supabase = createClient(event.cookies);
	event.locals.supabase = supabase;

	const {
		data: { user }
	} = await supabase.auth.getUser();

	if (user) {
		const { data: profile } = await supabaseAdmin
			.from('users')
			.select('id, org_id, role, name, email')
			.eq('id', user.id)
			.single();
		event.locals.user = profile?.org_id ? { ...profile, org_id: profile.org_id } : null;
	} else {
		event.locals.user = null;
	}

	if (requiresAuth(event)) {
		const current = event.locals.user;

		if (!current) {
			if (isApi(event)) return json({ error: 'Unauthorized' }, { status: 401 });
			redirect(303, '/login');
		}

		if (isAdminOnly(event) && current.role !== 'admin') {
			if (isApi(event)) return json({ error: 'Forbidden' }, { status: 403 });
			if (event.request.method !== 'GET') error(403, 'Forbidden');
			redirect(303, '/visits');
		}

		if (!(await routeParamsBelongToOrg(event.route.id!, event.params, current.org_id))) {
			if (isApi(event)) return json({ error: 'Not found' }, { status: 404 });
			error(404, 'Not found');
		}

		if (
			current.role !== 'admin' &&
			event.request.method !== 'GET' &&
			event.route.id!.startsWith('/(app)/visits/[id]') &&
			!(await visitAssignedTo(event.params.id!, current.id, current.org_id))
		) {
			error(403, 'Forbidden');
		}
	}

	return resolve(event, {
		filterSerializedResponseHeaders: (name) =>
			name === 'content-range' || name === 'x-supabase-api-version'
	});
};
