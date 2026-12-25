import { redirect, fail } from '@sveltejs/kit';
import { PUBLIC_SITE_URL } from '$env/static/public';
import type { Actions, PageServerLoad } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';

export const load: PageServerLoad = async ({ locals }) => {
	if (locals.user) throw redirect(303, '/');
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const email = form.get('email') as string;
		const password = form.get('password') as string;
		const name = form.get('name') as string;

		const { data, error } = await locals.supabase.auth.signUp({
			email,
			password,
			options: {
				data: { name },
				emailRedirectTo: `${PUBLIC_SITE_URL}/login`
			}
		});

		if (error) return fail(400, { error: error.message, email, name });
		if (!data.user) return fail(400, { error: 'Could not create user.', email, name });
		if (data.user.identities?.length === 0) {
			return fail(400, { error: 'An account with this email already exists.', email, name });
		}
		const userId = data.user.id;

		const abort = async (message: string, orgId?: string) => {
			if (orgId) await admin.from('organizations').delete().eq('id', orgId);
			const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
			if (deleteError) console.error('Could not roll back sign-up', userId, deleteError);
			return fail(400, { error: message, email, name });
		};

		const slug =
			email
				.split('@')[0]
				.toLowerCase()
				.replace(/[^a-z0-9]/g, '-') +
			'-' +
			Math.random().toString(36).slice(2, 8);

		const { data: org, error: orgError } = await admin
			.from('organizations')
			.insert({ name, email, slug })
			.select('id')
			.single();

		if (orgError) return abort(orgError.message);

		const { error: userError } = await admin
			.from('users')
			.insert({ id: userId, org_id: org.id, role: 'admin', name, email });

		if (userError) return abort(userError.message, org.id);

		throw redirect(303, `/register/verify?email=${encodeURIComponent(email)}`);
	}
};
