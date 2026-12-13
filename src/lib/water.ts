/**
 * Water chemistry: ideal ranges for each water-test parameter, reading status, trend alerts,
 * dosing recommendations and how a recommended dose is added to the "chemicals added" lines.
 */
import type { ChemicalAdded, WaterParamKey } from '$lib/database';

export interface WaterParam {
	key: WaterParamKey;
	label: string;
	/** Compact label for tight grids (visit detail). */
	shortLabel: string;
	unit: string;
	min: number;
	max: number;
	/** Target value that dosing aims for. */
	ideal: number;
	/** `step` of the number input. */
	step: string;
}

export const WATER_PARAMS: readonly WaterParam[] = [
	{
		key: 'ph',
		label: 'pH',
		shortLabel: 'pH',
		unit: '',
		min: 7.2,
		max: 7.6,
		ideal: 7.4,
		step: '0.1'
	},
	{
		key: 'chlorine',
		label: 'Free chlorine',
		shortLabel: 'Chlorine',
		unit: 'ppm',
		min: 1,
		max: 3,
		ideal: 2,
		step: '0.1'
	},
	{
		key: 'alkalinity',
		label: 'Alkalinity',
		shortLabel: 'Alkalinity',
		unit: 'ppm',
		min: 80,
		max: 120,
		ideal: 100,
		step: '1'
	},
	{
		key: 'stabiliser',
		label: 'Stabiliser (CYA)',
		shortLabel: 'Stabiliser',
		unit: 'ppm',
		min: 30,
		max: 50,
		ideal: 40,
		step: '1'
	},
	{
		key: 'salt',
		label: 'Salt',
		shortLabel: 'Salt',
		unit: 'ppm',
		min: 3000,
		max: 4500,
		ideal: 3750,
		step: '50'
	},
	{
		key: 'calcium_hardness',
		label: 'Calcium hardness',
		shortLabel: 'Calcium',
		unit: 'ppm',
		min: 200,
		max: 400,
		ideal: 300,
		step: '5'
	}
];

export type WaterStatus = 'ok' | 'low' | 'high' | 'empty';

/** One set of readings (a visit_checklists row or part of one). */
export type WaterReadings = Partial<Record<WaterParamKey, number | null>>;

/** Parses the text of a reading input; `null` when empty or not a number. */
export function parseReading(text: string): number | null {
	const v = parseFloat(text);
	return isNaN(v) ? null : v;
}

export function waterStatus(value: number | null | undefined, param: WaterParam): WaterStatus {
	if (value == null) return 'empty';
	if (value < param.min) return 'low';
	if (value > param.max) return 'high';
	return 'ok';
}

export const WATER_STATUS_STYLE: Record<WaterStatus, { bg: string; badge: string; text: string }> =
	{
		ok: { bg: 'bg-green-50 border-green-200', badge: 'bg-green-100 text-green-700', text: 'OK' },
		low: { bg: 'bg-amber-50 border-amber-200', badge: 'bg-amber-100 text-amber-700', text: 'Low' },
		high: { bg: 'bg-red-50 border-red-200', badge: 'bg-red-100 text-red-700', text: 'High' },
		empty: { bg: 'bg-white border-border', badge: '', text: '' }
	};

export interface TrendAlert {
	param: WaterParam;
	direction: 'high' | 'low';
	/** Consecutive visits (counting back from the latest) with that status. */
	count: number;
}

/**
 * Parameters that have been out of range in the same direction for 2+ consecutive visits,
 * counting back from the last entry. `history` is ordered oldest → newest.
 */
export function trendAlerts(history: (WaterReadings | null)[]): TrendAlert[] {
	if (history.length < 2) return [];
	const alerts: TrendAlert[] = [];
	for (const param of WATER_PARAMS) {
		const statuses = history.map((r) => waterStatus(r?.[param.key], param));
		const last = statuses[statuses.length - 1];
		if (last !== 'high' && last !== 'low') continue;
		let count = 0;
		for (let i = statuses.length - 1; i >= 0 && statuses[i] === last; i--) count++;
		if (count >= 2) alerts.push({ param, direction: last, count });
	}
	return alerts;
}

// ─── Dosing ───

export interface DosingRecommendation {
	action: string;
	/** Human-readable amount, e.g. "350 g", "1.2 L", "~15% water". */
	amount: string;
}

const NEEDS_VOLUME = 'Volume needed for dosing';

const gramsOrKg = (g: number) => (g >= 1000 ? `${(g / 1000).toFixed(2)} kg` : `${g} g`);
const mlOrL = (ml: number) => (ml >= 1000 ? `${(ml / 1000).toFixed(1)} L` : `${ml} mL`);
const waterReplacement = (val: number, ideal: number): DosingRecommendation => ({
	action: 'Partial water replacement recommended',
	amount: `~${Math.round(((val - ideal) / val) * 100)}% water`
});

/**
 * What to add to bring `value` back into range, for a pool of `volumeLitres`.
 * `null` when the reading is in range.
 */
export function dosingRecommendation(
	param: WaterParam,
	value: number,
	volumeLitres: number | null
): DosingRecommendation | null {
	const { min, max, ideal } = param;
	if (value >= min && value <= max) return null;
	const low = value < min;
	const vol = volumeLitres;

	switch (param.key) {
		case 'ph': {
			const action = low ? 'Add soda ash (Na₂CO₃)' : 'Add dry acid (NaHSO₄)';
			if (!vol) return { action, amount: NEEDS_VOLUME };
			const steps = Math.abs(ideal - value) / 0.1;
			return { action, amount: gramsOrKg(Math.round((steps * 15 * vol) / 10000)) };
		}
		case 'chlorine': {
			if (!low) {
				return { action: 'Allow to dissipate naturally or reduce exposure time', amount: '—' };
			}
			const action = 'Add liquid chlorine';
			if (!vol) return { action, amount: NEEDS_VOLUME };
			return { action, amount: mlOrL(Math.round((ideal - value) * vol * 0.0075)) };
		}
		case 'alkalinity': {
			const action = low ? 'Add buffer (sodium bicarbonate)' : 'Add dry acid (sodium bisulfate)';
			if (!vol) return { action, amount: NEEDS_VOLUME };
			const factor = low ? 1.4 : 1.2;
			const kg = ((Math.abs(ideal - value) / 10) * factor * vol) / 100000;
			return { action, amount: `${kg.toFixed(2)} kg` };
		}
		case 'stabiliser': {
			if (!low) return waterReplacement(value, ideal);
			const action = 'Add stabiliser (cyanuric acid)';
			if (!vol) return { action, amount: NEEDS_VOLUME };
			const kg = (((ideal - value) / 10) * 1.0 * vol) / 100000;
			return { action, amount: `${kg.toFixed(2)} kg` };
		}
		case 'salt': {
			if (!low) return waterReplacement(value, ideal);
			const action = 'Add pool salt';
			if (!vol) return { action, amount: NEEDS_VOLUME };
			return { action, amount: `${(((ideal - value) * vol) / 1_000_000).toFixed(1)} kg` };
		}
		case 'calcium_hardness': {
			if (!low) return waterReplacement(value, ideal);
			const action = 'Add calcium hardness increaser';
			if (!vol) return { action, amount: NEEDS_VOLUME };
			const kg = (((ideal - value) / 10) * 1.5 * vol) / 100000;
			return { action, amount: `${kg.toFixed(2)} kg` };
		}
	}
}

// ─── Chemicals added ───

/** A "chemicals added" row while editing: `amount` is the input text. Custom rows have no product_id. */
export interface ChemLine {
	product_id: string;
	name: string;
	unit: string;
	unit_price: number;
	amount: string;
}

export const CHEMICAL_UNITS = ['L', 'mL', 'kg', 'g', 'tabs'] as const;

export function chemLinesTotal(lines: ChemLine[]): number {
	return lines.reduce((sum, c) => {
		const a = parseFloat(c.amount);
		return sum + (isNaN(a) ? 0 : a * c.unit_price);
	}, 0);
}

/** Lines with a positive amount, in the shape stored in visit_checklists.chemicals_added. */
export function toChemicalsAdded(lines: ChemLine[]): ChemicalAdded[] {
	return lines
		.filter((c) => c.amount !== '' && parseFloat(c.amount) > 0)
		.map((c) => ({
			product_id: c.product_id,
			name: c.name,
			unit: c.unit,
			unit_price: c.unit_price,
			amount: parseFloat(c.amount)
		}));
}

/** Catalog keywords of the product that corrects each out-of-range case. */
const DOSE_PRODUCT_KEYWORDS: Partial<Record<`${WaterParamKey}_${'low' | 'high'}`, string[]>> = {
	ph_low: ['soda ash', 'sodium carbonate', 'ph increaser', 'ph up'],
	ph_high: ['dry acid', 'sodium bisulfate', 'ph reducer', 'ph down', 'acid'],
	chlorine_low: ['liquid chlorine', 'chlorine', 'sodium hypochlorite'],
	alkalinity_low: ['buffer', 'sodium bicarbonate', 'bicarb', 'alkalinity up'],
	alkalinity_high: ['dry acid', 'acid'],
	stabiliser_low: ['stabiliser', 'stabilizer', 'cyanuric', 'cya'],
	salt_low: ['salt', 'pool salt', 'sodium chloride'],
	calcium_hardness_low: ['calcium', 'hardness', 'calcium hardness']
};

/** Parses "350 g" / "1.2 L"… normalising g → kg and mL → L. */
function parseDoseAmount(text: string): { value: number; unit: string } | null {
	const m = text.match(/^([\d.]+)\s*(kg|g|L|mL|tabs)?$/i);
	if (!m) return null;
	let value = parseFloat(m[1]);
	let unit = m[2] ?? 'g';
	if (unit.toLowerCase() === 'g') {
		value = value / 1000;
		unit = 'kg';
	}
	if (unit.toLowerCase() === 'ml') {
		value = value / 1000;
		unit = 'L';
	}
	return { value, unit };
}

const formatAmount = (n: number) => n.toFixed(2).replace(/\.00$/, '');

/**
 * Returns `lines` with the recommended dose for `value` added: to the matching catalog product
 * if there is one, otherwise to (or as) a custom line named after the recommendation.
 * Returns `lines` unchanged when there is nothing to dose.
 */
export function addRecommendedDose(
	lines: ChemLine[],
	param: WaterParam,
	value: number,
	volumeLitres: number | null
): ChemLine[] {
	const status = waterStatus(value, param);
	if (status !== 'low' && status !== 'high') return lines;

	const rec = dosingRecommendation(param, value, volumeLitres);
	const keywords = DOSE_PRODUCT_KEYWORDS[`${param.key}_${status}`];
	if (!rec || !keywords) return lines;

	const parsed = parseDoseAmount(rec.amount);
	if (!parsed) return lines;

	const productIdx = lines.findIndex(
		(line) =>
			line.product_id && keywords.some((kw) => line.name.toLowerCase().includes(kw.toLowerCase()))
	);
	if (productIdx !== -1) {
		const line = lines[productIdx];
		let amount = parsed.value;
		// Only convert if the catalog unit differs from the normalised unit
		const lineUnit = line.unit.toLowerCase();
		if (parsed.unit.toLowerCase() === 'kg' && lineUnit === 'g') amount *= 1000;
		if (parsed.unit.toLowerCase() === 'l' && lineUnit === 'ml') amount *= 1000;
		const existing = parseFloat(line.amount) || 0;
		return lines.map((l, i) =>
			i === productIdx ? { ...l, amount: formatAmount(existing + amount) } : l
		);
	}

	const recName = rec.action
		.replace(/^Add\s+/i, '')
		.split('(')[0]
		.trim();
	const customIdx = lines.findIndex(
		(line) => !line.product_id && line.name.toLowerCase() === recName.toLowerCase()
	);
	if (customIdx !== -1) {
		const existing = parseFloat(lines[customIdx].amount) || 0;
		return lines.map((l, i) =>
			i === customIdx ? { ...l, amount: formatAmount(existing + parsed.value) } : l
		);
	}
	return [
		...lines,
		{
			product_id: '',
			name: recName,
			unit: parsed.unit,
			unit_price: 0,
			amount: formatAmount(parsed.value)
		}
	];
}
