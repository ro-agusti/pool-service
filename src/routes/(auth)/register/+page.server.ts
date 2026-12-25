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

		// 1. Crear auth user (signUp envía el email de verificación automáticamente)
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
		// With email confirmation on, signing up an existing email returns that user with no
		// identities instead of an error. Stop here: never create an org for (or delete) them.
		if (data.user.identities?.length === 0) {
			return fail(400, { error: 'An account with this email already exists.', email, name });
		}
		const userId = data.user.id;

		/** Undo the sign-up so the email can register again, then report the failure. */
		const abort = async (message: string, orgId?: string) => {
			// org-scope-ok: rolls back the organization this sign-up just created
			if (orgId) await admin.from('organizations').delete().eq('id', orgId);
			const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
			if (deleteError) console.error('Could not roll back sign-up', userId, deleteError);
			return fail(400, { error: message, email, name });
		};

		// 2. Crear org y user row con service role (bypass RLS)

		const slug =
			email
				.split('@')[0]
				.toLowerCase()
				.replace(/[^a-z0-9]/g, '-') +
			'-' +
			Math.random().toString(36).slice(2, 8);

		// org-scope-ok: creates the organization; there is no org_id yet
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

		// 3. Redirigir a pantalla de verificación
		throw redirect(303, `/register/verify?email=${encodeURIComponent(email)}`);
	}
};
