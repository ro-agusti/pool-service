import { fail } from '@sveltejs/kit';
import type { PageServerLoad, Actions } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';

export const load: PageServerLoad = async ({ locals }) => {
	const { data: orgSettings } = await admin
		.from('org_settings')
		.select('*')
		.eq('org_id', locals.user!.org_id)
		.maybeSingle();
	return { orgSettings: orgSettings ?? null };
};

export const actions: Actions = {
	save: async ({ request, locals }) => {
		const form = await request.formData();

		const text = (key: string) => (form.get(key) as string | null)?.trim() || null;
		const values = {
			business_name: text('business_name'),
			address: text('address'),
			suburb: text('suburb'),
			state: text('state'),
			postcode: text('postcode'),
			phone: text('phone'),
			email: text('email'),
			abn: text('abn'),
			logo_url: text('logo_url')
		};

		const { error } = await admin
			.from('org_settings')
			.upsert({ org_id: locals.user!.org_id, ...values }, { onConflict: 'org_id' });
		if (error) {
			return fail(500, { error: 'Could not save business details. Please try again.', ...values });
		}

		const { data: orgSettings } = await admin
			.from('org_settings')
			.select('*')
			.eq('org_id', locals.user!.org_id)
			.maybeSingle();

		return { orgSettings };
	}
};
