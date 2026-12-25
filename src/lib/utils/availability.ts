// Technician availability based on `users.working_days` (1 = Mon … 7 = Sun).
// Safe to import from both server and browser code.

import { WEEKDAYS, WEEKDAYS_SHORT } from '$lib/constants';
import { dayOfWeek } from './dates';

/** Used when a technician has no `working_days` set. */
export const DEFAULT_WORKING_DAYS = [1, 2, 3, 4, 5];

/** Whether the technician works on `dow` (Monday = 0 … Sunday = 6). */
export function worksOnDay(workingDays: number[] | null | undefined, dow: number): boolean {
	return (workingDays ?? DEFAULT_WORKING_DAYS).includes(dow + 1);
}

/** Working days as a short label: 'Mon–Fri', 'Mon, Wed, Fri', or 'no days'. */
export function formatWorkingDays(workingDays: number[] | null | undefined): string {
	const days = [...new Set(workingDays ?? DEFAULT_WORKING_DAYS)]
		.filter((d) => d >= 1 && d <= 7)
		.sort((a, b) => a - b);
	if (days.length === 0) return 'no days';

	// Collapse consecutive runs of 3+ days into ranges ('Mon–Thu').
	const parts: string[] = [];
	let start = 0;
	for (let i = 1; i <= days.length; i++) {
		if (i < days.length && days[i] === days[i - 1] + 1) continue;
		const run = days.slice(start, i).map((d) => WEEKDAYS_SHORT[d - 1]);
		parts.push(run.length >= 3 ? `${run[0]}–${run[run.length - 1]}` : run.join(', '));
		start = i;
	}
	return parts.join(', ');
}

interface Technician {
	name: string | null;
	working_days: number[] | null;
}

/**
 * Why `tech` can't take a visit on `dow` (Monday = 0 … Sunday = 6),
 * e.g. "Juan doesn't work on Fridays (works Mon–Thu)". Null when there's no conflict.
 */
export function dayOffReason(tech: Technician, dow: number): string | null {
	if (worksOnDay(tech.working_days, dow)) return null;
	const name = tech.name ?? 'This technician';
	return `${name} doesn't work on ${WEEKDAYS[dow]}s (works ${formatWorkingDays(tech.working_days)})`;
}

/** `dayOffReason` for a 'YYYY-MM-DD' date. */
export function dayOffReasonOn(tech: Technician, date: string): string | null {
	return date ? dayOffReason(tech, dayOfWeek(date)) : null;
}

export type MemberStatus = 'active' | 'away' | 'deactivated';

interface AwayPeriod {
	away_from: string | null;
	away_to: string | null;
}

/** A team member's status on `today`: deactivated, away (within the away period), or active. */
export function memberStatus(
	member: AwayPeriod & { active: boolean | null },
	today: string
): MemberStatus {
	if (member.active === false) return 'deactivated';
	if (member.away_from && member.away_to && member.away_from <= today && today <= member.away_to)
		return 'away';
	return 'active';
}

/** Whether the member has an away period that hasn't ended yet (current or upcoming). */
export function hasAwayPeriod(member: AwayPeriod, today: string): boolean {
	return !!member.away_from && !!member.away_to && today <= member.away_to;
}
