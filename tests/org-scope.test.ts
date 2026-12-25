import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALLOW_MARKER, findUnscopedQueries } from './org-scope';

const ROOT = join(import.meta.dirname, '..');

/** Server-side source files: the only place `supabaseAdmin` can be imported. */
function sourceFiles(): string[] {
	return readdirSync(join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
		.filter((f) => /\.(ts|js)$/.test(f) && !f.endsWith('.d.ts') && !f.endsWith('database.types.ts'))
		.map((f) => join('src', f));
}

describe('service-role queries are scoped to the organization', () => {
	it('every supabaseAdmin query filters on org_id, a route param or the signed-in user', () => {
		const problems = sourceFiles().flatMap((file) =>
			findUnscopedQueries(readFileSync(join(ROOT, file), 'utf8')).map(
				(q) => `${file}:${q.line}  ${q.table}: ${q.chain}`
			)
		);
		expect(
			problems,
			`These supabaseAdmin queries aren't scoped to the organization. supabaseAdmin bypasses RLS, so add ` +
				`.eq('org_id', locals.user!.org_id), check the id first with $lib/server/guards, or, if ` +
				`the query is safe without it, put "// ${ALLOW_MARKER} <reason>" on the line above.`
		).toEqual([]);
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

	it('accepts a query marked safe on the line above', () => {
		expect(
			findUnscopedQueries(
				file(
					`// ${ALLOW_MARKER} the row was just created by this request\nawait admin.from('users').select('id');`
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
