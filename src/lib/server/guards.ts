import { supabaseAdmin } from './supabase-admin';

/** Tables that carry an org_id column and can be ownership-checked. */
export type OrgTable =
	| 'visits'
	| 'customers'
	| 'properties'
	| 'service_plans'
	| 'users'
	| 'products';

/** True when every id exists in `table` and belongs to `orgId`. */
export async function allBelongToOrg(
	table: OrgTable,
	ids: (string | null | undefined)[],
	orgId: string
): Promise<boolean> {
	const unique = [...new Set(ids.filter((id): id is string => !!id))];
	if (unique.length === 0) return false;

	const { count, error } = await supabaseAdmin
		.from(table)
		.select('id', { count: 'exact', head: true })
		.eq('org_id', orgId)
		.in('id', unique);

	return !error && count === unique.length;
}

/** True when `id` exists in `table` and belongs to `orgId`. */
export function belongsToOrg(table: OrgTable, id: string | null | undefined, orgId: string) {
	return allBelongToOrg(table, [id], orgId);
}

/** True when the visit belongs to `orgId` and is assigned to `userId`. */
export async function visitAssignedTo(visitId: string, userId: string, orgId: string) {
	const { count, error } = await supabaseAdmin
		.from('visits')
		.select('id', { count: 'exact', head: true })
		.eq('id', visitId)
		.eq('org_id', orgId)
		.eq('technician_id', userId);
	return !error && count === 1;
}

// ── Route params ─────────────────────────────────────────────────────────────

/** Which table each dynamic route param refers to. `id` depends on the route. */
const PARAM_TABLES: Record<string, OrgTable> = {
	propertyId: 'properties',
	planId: 'service_plans',
	userId: 'users'
};

function tableForParam(routeId: string, param: string): OrgTable | null {
	if (param !== 'id') return PARAM_TABLES[param] ?? null;
	if (routeId.startsWith('/(app)/visits/[id]')) return 'visits';
	if (routeId.startsWith('/(app)/customers/[id]')) return 'customers';
	return null;
}

/**
 * Checks that every dynamic param of an (app) route (visit, customer, property,
 * plan, team member) belongs to the user's org. Runs in hooks, so it covers
 * load functions AND form actions.
 */
export async function routeParamsBelongToOrg(
	routeId: string,
	params: Partial<Record<string, string>>,
	orgId: string
): Promise<boolean> {
	const checks = Object.entries(params).map(([param, value]) => {
		const table = tableForParam(routeId, param);
		return table ? belongsToOrg(table, value, orgId) : Promise.resolve(true);
	});
	return (await Promise.all(checks)).every(Boolean);
}
