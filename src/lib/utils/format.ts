// Display formatting helpers (safe for server and browser).

import { WEEKDAYS } from '$lib/constants';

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
