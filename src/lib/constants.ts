export type VisitStatus = 'pending' | 'in_progress' | 'completed' | 'skipped' | 'cancelled';

export const WEEKDAYS = [
	'Monday',
	'Tuesday',
	'Wednesday',
	'Thursday',
	'Friday',
	'Saturday',
	'Sunday'
] as const;

export const WEEKDAYS_SHORT = WEEKDAYS.map((d) => d.slice(0, 3));

export const RECURRENCES = ['weekly', 'fortnightly', 'monthly'] as const;

export const AU_STATES = ['NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT'] as const;

export const POOL_TYPES = ['concrete', 'fibreglass', 'vinyl'] as const;

export const PLAN_TIME_SLOTS = Array.from({ length: 25 }, (_, i) => {
	const minutes = 6 * 60 + i * 30;
	return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${minutes % 60 === 0 ? '00' : '30'}`;
});

export const VISIT_STATUS_STYLES: Record<VisitStatus, string> = {
	pending: 'bg-blue-50 text-blue-600 border-blue-200',
	in_progress: 'bg-amber-50 text-amber-600 border-amber-200',
	completed: 'bg-green-50 text-green-600 border-green-200',
	skipped: 'bg-slate-100 text-slate-500 border-slate-200',
	cancelled: 'bg-red-50 text-red-400 border-red-200'
};

export const VISIT_STATUS_COLORS: Record<VisitStatus, string> = {
	pending: '#0EA5E9',
	in_progress: '#F59E0B',
	completed: '#22C55E',
	skipped: '#94A3B8',
	cancelled: '#EF4444'
};

export function visitStatusColor(status: string | null | undefined): string {
	return VISIT_STATUS_COLORS[status as VisitStatus] ?? VISIT_STATUS_COLORS.pending;
}

export const TECH_COLORS = [
	'#0EA5E9',
	'#8B5CF6',
	'#F59E0B',
	'#22C55E',
	'#EF4444',
	'#EC4899',
	'#14B8A6',
	'#F97316'
] as const;

export const UNASSIGNED_COLOR = '#94A3B8';

export function techColorMap(technicians: readonly { id: string }[]): Record<string, string> {
	return Object.fromEntries(technicians.map((t, i) => [t.id, TECH_COLORS[i % TECH_COLORS.length]]));
}
