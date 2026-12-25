import type { PageServerLoad, Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { belongsToOrg } from '$lib/server/guards';
import { updateVisit } from '$lib/server/visits';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { todayISO, weekOf, monthRange, dayOfWeek } from '$lib/utils/dates';
import { dayOffReason, worksOnDay } from '$lib/utils/availability';
import type { CoverageDay } from '$lib/types/visits';

export const load: PageServerLoad = async ({ locals, url }) => {
	const user = locals.user!;
	const isAdmin = user.role === 'admin';
	const today = todayISO();
	const dateParam = url.searchParams.get('date');
	const selectedDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today;

	const weekDays = weekOf(selectedDate);
	const [sy, sm] = selectedDate.split('-').map(Number);
	const { start: monthStart, end: monthEnd } = monthRange(sy, sm);

	/** Technicians only see their own visits; admins see the whole org (via RLS). */
	const visitsOf = <Q extends { eq: (column: 'technician_id', value: string) => Q }>(query: Q) =>
		isAdmin ? query : query.eq('technician_id', user.id);

	// None of these depend on each other, so they run in parallel.
	const [
		{ data: weekVisits },
		{ data: monthVisits },
		{ data: visitsRaw },
		{ data: backlogRaw },
		{ data: weekVisitsAll },
		{ data: activeTechs }
	] = await Promise.all([
		// Week strip
		visitsOf(
			locals.supabase
				.from('visits')
				.select('scheduled_date')
				.gte('scheduled_date', weekDays[0])
				.lte('scheduled_date', weekDays[6])
		),
		// Month calendar dots
		visitsOf(
			locals.supabase
				.from('visits')
				.select('scheduled_date, status')
				.gte('scheduled_date', monthStart)
				.lte('scheduled_date', monthEnd)
		),
		// The selected day's visits
		visitsOf(
			locals.supabase
				.from('visits')
				.select(
					`
    id, status, scheduled_time, type, notes, skip_reason, technician_id,
    service_plans ( recurrence, preferred_day_of_week ),
    properties (
      id, address, suburb, state, postcode, lat, lng,
      customers ( id, name, phone )
    ),
    invoices ( status )
  `
				)
				.eq('scheduled_date', selectedDate)
				.order('scheduled_time')
		),
		// Backlog
		visitsOf(
			locals.supabase
				.from('visits')
				.select(
					`
    id, status, scheduled_date, scheduled_time, skip_reason, technician_id,
    properties ( id, address, suburb, customers ( id, name ) )
  `
				)
				.in('status', ['pending', 'skipped'])
				.lt('scheduled_date', today)
				.order('scheduled_date')
		),
		// Weekly coverage (admin only)
		isAdmin
			? admin
					.from('visits')
					.select('id, scheduled_date, technician_id, status, properties ( suburb )')
					.eq('org_id', user.org_id)
					.gte('scheduled_date', weekDays[0])
					.lte('scheduled_date', weekDays[6])
					.in('status', ['pending', 'in_progress', 'completed'])
			: { data: [] },
		// Active technicians: coverage rows and the reschedule selector (admin only)
		isAdmin
			? admin
					.from('users')
					.select('id, name, working_days')
					.eq('org_id', user.org_id)
					.eq('active', true)
					.order('name')
			: { data: [] }
	]);

	const datesWithVisits = new Set((weekVisits ?? []).map((v) => v.scheduled_date));
	const weekDates = weekDays.map((date) => ({ date, hasVisits: datesWithVisits.has(date) }));

	const monthMap: Record<string, { total: number; completed: number }> = {};
	for (const v of monthVisits ?? []) {
		monthMap[v.scheduled_date] ??= { total: 0, completed: 0 };
		monthMap[v.scheduled_date].total++;
		if (v.status === 'completed') monthMap[v.scheduled_date].completed++;
	}

	// Technician names for the day's visits and the backlog. Active ones are already loaded for
	// admins; only the rest (e.g. deactivated technicians) need a lookup.
	const technicianMap: Record<string, string | null> = Object.fromEntries(
		(activeTechs ?? []).map((t) => [t.id, t.name])
	);
	const missingIds = [
		...new Set([...(visitsRaw ?? []), ...(backlogRaw ?? [])].map((v) => v.technician_id))
	].filter((id) => id && !(id in technicianMap));
	if (missingIds.length > 0) {
		const { data: techs } = await admin
			.from('users')
			.select('id, name')
			.eq('org_id', user.org_id)
			.in('id', missingIds);
		for (const t of techs ?? []) technicianMap[t.id] = t.name;
	}
	const withTechnicianName = <T extends { technician_id: string }>(v: T) => ({
		...v,
		technician_name: technicianMap[v.technician_id] ?? null
	});

	// Weekly coverage: per day, each active technician's visit count and suburbs (admin only)
	const technicians = activeTechs ?? [];
	const weeklyCoverage: CoverageDay[] = isAdmin
		? weekDays.map((date) => {
				const dow = dayOfWeek(date);
				const dayVisits = (weekVisitsAll ?? []).filter((v) => v.scheduled_date === date);
				const techGroups = technicians.map((tech) => {
					const visits = dayVisits.filter((v) => v.technician_id === tech.id);
					const suburbs = [
						...new Set(visits.map((v) => v.properties?.suburb).filter((s): s is string => !!s))
					];
					return {
						techId: tech.id,
						techName: tech.name,
						worksThisDay: worksOnDay(tech.working_days, dow),
						conflictReason: visits.length > 0 ? dayOffReason(tech, dow) : null,
						visits: visits.length,
						suburbs
					};
				});
				const unassigned = dayVisits.filter((v) => !v.technician_id).length;
				return { date, dow, techGroups, unassigned };
			})
		: [];

	return {
		visits: (visitsRaw ?? []).map(withTechnicianName),
		backlog: (backlogRaw ?? []).map(withTechnicianName),
		selectedDate,
		today,
		weekDates,
		weeklyCoverage,
		monthMap,
		monthYear: { year: sy, month: sm },
		technicians
	};
};

export const actions: Actions = {
	startVisit: async ({ request, locals }) => {
		const form = await request.formData();
		const visitId = form.get('visitId') as string;
		const fromRoute = form.get('fromRoute') === 'true';

		if (!(await updateVisit(locals.user!, visitId, { status: 'in_progress' })))
			return fail(404, { error: 'Visit not found' });

		throw redirect(303, `/visits/${visitId}${fromRoute ? '?from=route' : ''}`);
	},

	rescheduleVisit: async ({ request, locals }) => {
		const form = await request.formData();
		const visitId = form.get('visitId') as string;
		const newDate = form.get('newDate') as string;
		const newTechId = form.get('newTechId') as string;

		if (!(await belongsToOrg('users', newTechId, locals.user!.org_id)))
			return fail(400, { error: 'Invalid technician' });

		// A skipped visit (e.g. from the backlog) that gets a new date is pending again.
		const { data: current } = await admin
			.from('visits')
			.select('status')
			.eq('id', visitId)
			.eq('org_id', locals.user!.org_id)
			.maybeSingle();
		if (!current) return fail(404, { error: 'Visit not found' });

		const updated = await updateVisit(
			locals.user!,
			visitId,
			{
				scheduledDate: newDate,
				technicianId: newTechId,
				...(current.status === 'skipped' && { status: 'pending' as const })
			},
			(before) => `Rescheduled${before.technician_id !== newTechId ? ' + technician changed' : ''}`
		);
		if (!updated) return fail(404, { error: 'Visit not found' });
	},

	skipVisit: async ({ request, locals }) => {
		const form = await request.formData();
		const visitId = form.get('visitId') as string;
		const skipReason = form.get('skipReason') as string;

		const updated = await updateVisit(
			locals.user!,
			visitId,
			{ status: 'skipped', skipReason },
			skipReason
		);
		if (!updated) return fail(404, { error: 'Visit not found' });
	},

	cancelVisit: async ({ request, locals }) => {
		const form = await request.formData();
		const visitId = form.get('visitId') as string;

		if (!(await updateVisit(locals.user!, visitId, { status: 'cancelled' })))
			return fail(404, { error: 'Visit not found' });
	},

	moveToDay: async ({ request, locals }) => {
		const form = await request.formData();
		const visitId = form.get('visitId') as string;
		const targetDate = form.get('targetDate') as string;

		const updated = await updateVisit(
			locals.user!,
			visitId,
			{ scheduledDate: targetDate, status: 'pending' },
			'Moved from backlog'
		);
		if (!updated) return fail(404, { error: 'Visit not found' });
	}
};
