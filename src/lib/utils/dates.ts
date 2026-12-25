export const TIMEZONE = 'Australia/Sydney';

export function todayISO(): string {
	return new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE });
}

export function nowMinutes(): number {
	const parts = new Intl.DateTimeFormat('en-AU', {
		timeZone: TIMEZONE,
		hour: 'numeric',
		minute: 'numeric',
		hourCycle: 'h23'
	}).formatToParts(new Date());
	const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
	return part('hour') * 60 + part('minute');
}

export function toISODate(year: number, month: number, day: number): string {
	return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parse(date: string): Date {
	const [y, m, d] = date.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d));
}

function format(date: Date): string {
	return date.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
	const d = parse(date);
	d.setUTCDate(d.getUTCDate() + days);
	return format(d);
}

export function daysBetween(from: string, to: string): number {
	return Math.round((parse(to).getTime() - parse(from).getTime()) / 86_400_000);
}

export function dayOfWeek(date: string): number {
	return (parse(date).getUTCDay() + 6) % 7;
}

export function weekOf(date: string): string[] {
	const monday = addDays(date, -dayOfWeek(date));
	return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function daysInMonth(year: number, month: number): number {
	return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function monthRange(year: number, month: number): { start: string; end: string } {
	return {
		start: toISODate(year, month, 1),
		end: toISODate(year, month, daysInMonth(year, month))
	};
}
