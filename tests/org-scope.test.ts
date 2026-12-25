import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findUnscopedQueries } from './org-scope';

const ROOT = join(import.meta.dirname, '..');

interface Allowed {
	file: string;
	chain: string;
	reason: string;
}

const ROUTE = 'src/routes/(app)/route/+page.server.ts';
const REGISTER = 'src/routes/(auth)/register/+page.server.ts';

const ALLOWED: Allowed[] = [
	{
		file: 'src/lib/server/visits.ts',
		chain: "from('visits').insert(visits)",
		reason: 'every row carries plan.orgId'
	},
	{
		file: 'src/routes/(app)/customers/+page.server.ts',
		chain: "from('customers').insert(rows)",
		reason: 'every row carries locals.user.org_id'
	},
	{
		file: ROUTE,
		chain: ".eq('route_id', route.id) .order('position')",
		reason: "route is the signed-in user's own"
	},
	{
		file: ROUTE,
		chain: ".eq('technician_id', user.id)",
		reason: 'saveRoute only receives locals.user'
	},
	{
		file: ROUTE,
		chain: ".delete() .eq('route_id', existing.id)",
		reason: "existing is the user's own route"
	},
	{
		file: ROUTE,
		chain: "from('routes').delete().eq('id', existing.id)",
		reason: "existing is the user's own route"
	},
	{
		file: ROUTE,
		chain: '.insert(routeVisits.map(',
		reason: 'route was just inserted with user.org_id'
	},
	{
		file: REGISTER,
		chain: "from('organizations').delete().eq('id', orgId)",
		reason: 'rolls back the organization this sign-up created'
	},
	{
		file: REGISTER,
		chain: '.insert({ name, email, slug })',
		reason: 'creates the organization; there is no org_id yet'
	}
];

function sourceFiles(): string[] {
	return readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
		.filter((f) => /\.(ts|js)$/.test(f) && !f.endsWith('.d.ts') && !f.endsWith('database.types.ts'))
		.map((f) => join('src', f));
}

const unscoped = sourceFiles().flatMap((file) =>
	findUnscopedQueries(readFileSync(join(ROOT, file), 'utf8')).map((q) => ({ file, ...q }))
);

const allowedFor = (q: { file: string; chain: string }) =>
	ALLOWED.find((a) => a.file === q.file && q.chain.includes(a.chain));

describe('service-role queries are scoped to the organization', () => {
	it('every supabaseAdmin query filters on org_id, a route param or the signed-in user', () => {
		const problems = unscoped
			.filter((q) => !allowedFor(q))
			.map((q) => `${q.file}:${q.line}  ${q.table}: ${q.chain}`);
		expect(
			problems,
			`These supabaseAdmin queries aren't scoped to the organization. supabaseAdmin bypasses ` +
				`RLS, so add .eq('org_id', locals.user!.org_id) or check the id first with ` +
				`$lib/server/guards. If a query is safe without it, add it to ALLOWED in ` +
				`tests/org-scope.test.ts with the reason.`
		).toEqual([]);
	});

	it('every ALLOWED entry still matches exactly one query', () => {
		const stale = ALLOWED.filter(
			(a) => unscoped.filter((q) => q.file === a.file && q.chain.includes(a.chain)).length !== 1
		).map((a) => `${a.file}: ${a.chain}`);
		expect(stale, 'Update or remove these ALLOWED entries in tests/org-scope.test.ts.').toEqual([]);
	});
});

describe('findUnscopedQueries', () => {
	const file = (body: string) =>
		`import { supabaseAdmin as admin } from '$lib/server/supabase-admin';\n${body}`;

	it('flags a lookup by id alone', () => {
		const found = findUnscopedQueries(
			file(`const { data } = await admin.from('users').select('id, name').in('id', ids);`)
		);
		expect(found.map((q) => q.table)).toEqual(['users']);
	});

	it('flags a multi-line update by id', () => {
		const found = findUnscopedQueries(
			file(`await admin\n\t.from('customers')\n\t.update({ x: 1 })\n\t.eq('id', customer.id);`)
		);
		expect(found).toHaveLength(1);
		expect(found[0].line).toBe(2);
	});

	it('accepts an org_id filter or an org_id in the inserted row', () => {
		expect(
			findUnscopedQueries(
				file(
					`await admin.from('visits').select('id').eq('id', id).eq('org_id', orgId);\n` +
						`await admin.from('products').insert({ name, org_id: orgId });`
				)
			)
		).toEqual([]);
	});

	it('accepts a filter on a route param or the signed-in user', () => {
		expect(
			findUnscopedQueries(
				file(
					`await admin.from('users').update({ name }).eq('id', params.userId);\n` +
						`await admin.from('routes').select('id').eq('technician_id', locals.user!.id);`
				)
			)
		).toEqual([]);
	});

	it('does not let a filter in a later query cover an earlier one', () => {
		const found = findUnscopedQueries(
			file(
				`await Promise.all([\n\tadmin.from('visits').select('id').eq('id', id),\n\tadmin.from('users').select('id').eq('org_id', orgId)\n]);`
			)
		);
		expect(found.map((q) => q.table)).toEqual(['visits']);
	});

	it('ignores files that do not import supabaseAdmin', () => {
		expect(findUnscopedQueries(`await supabase.from('users').select('id');`)).toEqual([]);
	});
});
