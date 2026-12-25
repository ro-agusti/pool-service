import { supabaseAdmin } from './supabase-admin';

export type OrgTable =
	| 'visits'
	| 'customers'
	| 'properties'
	| 'service_plans'
	| 'users'
	| 'products';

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

export function belongsToOrg(table: OrgTable, id: string | null | undefined, orgId: string) {
	return allBelongToOrg(table, [id], orgId);
}

export async function visitAssignedTo(visitId: string, userId: string, orgId: string) {
	const { count, error } = await supabaseAdmin
		.from('visits')
		.select('id', { count: 'exact', head: true })
		.eq('id', visitId)
		.eq('org_id', orgId)
		.eq('technician_id', userId);
	return !error && count === 1;
}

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
