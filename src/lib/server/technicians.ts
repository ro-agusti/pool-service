import { supabaseAdmin } from './supabase-admin';

/**
 * Names of the given users, keyed by id, limited to `orgId`. Ids from another organization are
 * left out, so a name never leaks across tenants. Null and repeated ids are ignored.
 */
export async function technicianNames(
	orgId: string,
	ids: (string | null | undefined)[]
): Promise<Record<string, string | null>> {
	const unique = [...new Set(ids.filter((id): id is string => !!id))];
	if (unique.length === 0) return {};

	const { data } = await supabaseAdmin
		.from('users')
		.select('id, name')
		.eq('org_id', orgId)
		.in('id', unique);
	return Object.fromEntries((data ?? []).map((t) => [t.id, t.name]));
}
