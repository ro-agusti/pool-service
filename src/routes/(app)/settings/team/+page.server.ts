// src/routes/(app)/settings/team/+page.server.ts
import { fail } from '@sveltejs/kit';
import { belongsToOrg } from '$lib/server/guards';
import type { Actions, PageServerLoad } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';

export const load: PageServerLoad = async ({ locals }) => {
	const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
	const { data: team } = await admin
		.from('users')
		.select('id, name, email, role, phone, address, working_days, active, away_from, away_to')
		.eq('org_id', locals.user!.org_id)
		.order('role')
		.order('name');

	// Compute status for each member
	const teamWithStatus = (team ?? []).map((m: any) => {
		let status: 'active' | 'away' | 'deactivated' = 'active';
		if (m.active === false) {
			status = 'deactivated';
		} else if (m.away_from && m.away_to && today <= m.away_to) {
			status = 'away';
		}
		return { ...m, status };
	});

	return { team: teamWithStatus };
};

export const actions: Actions = {
	createTechnician: async ({ request, locals }) => {
		const form = await request.formData();
		const name = form.get('name') as string;
		const email = form.get('email') as string;
		const password = form.get('password') as string;
		const phone = (form.get('phone') as string) || null;
		const address = (form.get('address') as string) || null;
		const workingDays = form.getAll('working_days').map(Number);

		if (!name || !email || !password)
			return fail(400, { error: 'Name, email and password are required' });
		if (password.length < 6) return fail(400, { error: 'Password must be at least 6 characters' });


		const { data: authUser, error: authError } = await admin.auth.admin.createUser({
			email,
			password,
			email_confirm: true
		});
		if (authError) return fail(400, { error: authError.message });

		const { error: profileError } = await admin.from('users').insert({
			id: authUser.user.id,
			org_id: locals.user!.org_id,
			name,
			email,
			role: 'technician',
			phone,
			address,
			active: true,
			working_days: workingDays.length > 0 ? workingDays : [1, 2, 3, 4, 5]
		});

		if (profileError) {
			await admin.auth.admin.deleteUser(authUser.user.id);
			return fail(400, { error: profileError.message });
		}

		return { success: true };
	},

	deleteTechnician: async ({ request, locals }) => {
		const form = await request.formData();
		const userId = form.get('userId') as string;

		if (userId === locals.user!.id) return fail(400, { error: "You can't delete yourself" });

		// Must check org membership BEFORE touching auth: deleteUser works on any user id.
		if (!(await belongsToOrg('users', userId, locals.user!.org_id))) {
			return fail(404, { error: 'Team member not found' });
		}

		await admin.auth.admin.deleteUser(userId);
		await admin.from('users').delete().eq('id', userId).eq('org_id', locals.user!.org_id);

		return { success: true };
	}
};
