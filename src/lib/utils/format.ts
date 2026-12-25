import { WEEKDAYS } from '$lib/constants';
import { addDays } from '$lib/utils/dates';

export function capitalize(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatTime(time: string | null | undefined): string {
	if (!time) return '';
	const [h, m] = time.slice(0, 5).split(':').map(Number);
	const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
	return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

export function formatRecurrence(
	plan: { recurrence: string; preferred_day_of_week: number } | null | undefined
): string {
	if (!plan) return '';
	const day = WEEKDAYS[plan.preferred_day_of_week];
	if (plan.recurrence === 'weekly') return `Every ${day}`;
	if (plan.recurrence === 'fortnightly') return `Every 2nd ${day}`;
	if (plan.recurrence === 'monthly') return `Monthly on ${day}s`;
	return '';
}

const DATE_FORMATS = {
	short: { day: 'numeric', month: 'short' },
	weekday: { weekday: 'short', day: 'numeric', month: 'short' },
	weekdayLong: { weekday: 'long', day: 'numeric', month: 'short' },
	medium: { day: 'numeric', month: 'short', year: 'numeric' },
	weekdayYear: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
	long: { day: 'numeric', month: 'long', year: 'numeric' },
	full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
	monthYear: { month: 'long', year: 'numeric' }
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateFormat = keyof typeof DATE_FORMATS;

export function formatDate(date: string, format: DateFormat = 'short'): string {
	return new Date(date + 'T00:00:00').toLocaleDateString('en-AU', DATE_FORMATS[format]);
}

export function formatDayLabel(
	date: string,
	today: string,
	format: DateFormat = 'weekday'
): string {
	if (date === today) return 'Today';
	if (date === addDays(today, 1)) return 'Tomorrow';
	return formatDate(date, format);
}
