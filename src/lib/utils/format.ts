// Display formatting helpers (safe for server and browser).

import { WEEKDAYS } from '$lib/constants';
import { addDays } from '$lib/utils/dates';

/** 'weekly' → 'Weekly' */
export function capitalize(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}

/** 'HH:MM[:SS]' → '9:30 AM'; empty string for null. */
export function formatTime(time: string | null | undefined): string {
	if (!time) return '';
	const [h, m] = time.slice(0, 5).split(':').map(Number);
	const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
	return `${h12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** A service plan's schedule, e.g. 'Every 2nd Tuesday'. */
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
	/** '13 Dec' */
	short: { day: 'numeric', month: 'short' },
	/** 'Sun 13 Dec' */
	weekday: { weekday: 'short', day: 'numeric', month: 'short' },
	/** 'Sunday 13 Dec' */
	weekdayLong: { weekday: 'long', day: 'numeric', month: 'short' },
	/** '13 Dec 2026' */
	medium: { day: 'numeric', month: 'short', year: 'numeric' },
	/** 'Sun 13 Dec 2026' */
	weekdayYear: { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' },
	/** '13 December 2026' */
	long: { day: 'numeric', month: 'long', year: 'numeric' },
	/** 'Sunday 13 December 2026' */
	full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
	/** 'December 2026' */
	monthYear: { month: 'long', year: 'numeric' }
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateFormat = keyof typeof DATE_FORMATS;

/** Formats a 'YYYY-MM-DD' date (en-AU), e.g. `formatDate('2026-12-13', 'weekday')` → 'Sun 13 Dec'. */
export function formatDate(date: string, format: DateFormat = 'short'): string {
	return new Date(date + 'T00:00:00').toLocaleDateString('en-AU', DATE_FORMATS[format]);
}

/** 'Today', 'Tomorrow', or the date in `format` (default 'Sun 13 Dec'). */
export function formatDayLabel(
	date: string,
	today: string,
	format: DateFormat = 'weekday'
): string {
	if (date === today) return 'Today';
	if (date === addDays(today, 1)) return 'Tomorrow';
	return formatDate(date, format);
}
