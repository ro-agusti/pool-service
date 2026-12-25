const SCOPED = [/\borg_id\b/, /\bparams\.\w+/, /\blocals\.user!?\.id\b/];

export interface UnscopedQuery {
	line: number;
	table: string;
	chain: string;
}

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

function codeOnly(source: string): string {
	return source.replace(
		/\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g,
		(m) => (m.startsWith('/') ? m.replace(/[^\n]/g, ' ') : m[0] + ' '.repeat(m.length - 2) + m[0])
	);
}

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

export function findUnscopedQueries(source: string): UnscopedQuery[] {
	const names = clientNames(source);
	if (names.length === 0) return [];

	const code = codeOnly(source);
	const found: UnscopedQuery[] = [];
	const fromRe = new RegExp(`\\b(?:${names.join('|')})\\s*\\.from\\(`, 'g');

	for (const m of code.matchAll(fromRe)) {
		const start = m.index;
		const chain = source.slice(start, expressionEnd(code, start));
		if (SCOPED.some((re) => re.test(chain))) continue;

		const line = source.slice(0, start).split('\n').length;

		const table = source.slice(start + m[0].length).match(/^\s*['"`](\w+)['"`]/)?.[1] ?? '?';
		found.push({ line, table, chain: chain.replace(/\s+/g, ' ').trim() });
	}
	return found;
}
