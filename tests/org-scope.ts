// Finds `supabaseAdmin` queries that aren't scoped to the organization. The service-role client bypasses RLS,
// so a query by id alone can read or change another organization's rows (CODING_STANDARDS.md,
// "Scope every service-role query to the user's org").

/**
 * A chain that mentions one of these is scoped: `org_id` itself; a route param, which
 * `routeParamsBelongToOrg` in hooks.server.ts has already checked against the org; or the
 * signed-in user's own id.
 */
const SCOPED = [/\borg_id\b/, /\bparams\.\w+/, /\blocals\.user!?\.id\b/];

/** Marks a query that is safe without an `org_id` filter. Put it on the line above, with a reason. */
export const ALLOW_MARKER = 'org-scope-ok:';

export interface UnscopedQuery {
	/** 1-based line of the `.from(` call. */
	line: number;
	table: string;
	/** The query chain as written, for the failure message. */
	chain: string;
}

/** Names the file binds the service-role client to (`supabaseAdmin`, or its `as` alias). */
function clientNames(source: string): string[] {
	const names: string[] = [];
	const importRe = /import\s*\{([^}]*)\}\s*from\s*['"][^'"]*supabase-admin['"]/g;
	for (const m of source.matchAll(importRe)) {
		for (const spec of m[1].split(',')) {
			const [name, alias] = spec.trim().split(/\s+as\s+/);
			if (name === 'supabaseAdmin') names.push(alias ?? name);
		}
	}
	return names;
}

/** Blanks out comments and string contents, keeping offsets, so brackets inside them don't count. */
function codeOnly(source: string): string {
	return source.replace(
		/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g,
		(m) => (m.startsWith('/') ? m.replace(/[^\n]/g, ' ') : m[0] + ' '.repeat(m.length - 2) + m[0])
	);
}

/**
 * The end offset of the expression that starts at `start`: the first `;` or `,` at depth 0, or the
 * bracket that closes the one the expression sits in.
 */
function expressionEnd(code: string, start: number): number {
	let depth = 0;
	for (let i = start; i < code.length; i++) {
		const c = code[i];
		if (c === '(' || c === '[' || c === '{') depth++;
		else if (c === ')' || c === ']' || c === '}') {
			if (depth === 0) return i;
			depth--;
		} else if (depth === 0 && (c === ';' || c === ',')) return i;
	}
	return code.length;
}

/** Every `supabaseAdmin.from(…)` chain in `source` that isn't scoped (see SCOPED) or marked. */
export function findUnscopedQueries(source: string): UnscopedQuery[] {
	const names = clientNames(source);
	if (names.length === 0) return [];

	const code = codeOnly(source);
	const lines = source.split('\n');
	const found: UnscopedQuery[] = [];
	const fromRe = new RegExp(`\\b(?:${names.join('|')})\\s*\\.from\\(`, 'g');

	for (const m of code.matchAll(fromRe)) {
		const start = m.index;
		const chain = source.slice(start, expressionEnd(code, start));
		if (SCOPED.some((re) => re.test(chain))) continue;

		const line = source.slice(0, start).split('\n').length;
		// The marker may sit on the line above the statement or anywhere inside the chain.
		const above = lines.slice(Math.max(0, line - 3), line).join('\n');
		if (above.includes(ALLOW_MARKER) || chain.includes(ALLOW_MARKER)) continue;

		// codeOnly() blanked the table name; read it from the original source.
		const table = source.slice(start + m[0].length).match(/^\s*['"`](\w+)['"`]/)?.[1] ?? '?';
		found.push({ line, table, chain: chain.replace(/\s+/g, ' ').trim() });
	}
	return found;
}
