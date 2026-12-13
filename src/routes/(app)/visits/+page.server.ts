import type { PageServerLoad, Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';
import { belongsToOrg } from '$lib/server/guards';
import { updateVisit } from '$lib/server/visits';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { todayISO, weekOf, monthRange, dayOfWeek } from '$lib/utils/dates';
import { dayOffReason, worksOnDay } from '$lib/utils/availability';

export const load: PageServerLoad = async ({ locals, url }) => {
	const dateParam = url.searchParams.get('date');
	const today = todayISO();
	const selectedDate = dateParam ?? today;

	const isAdmin = locals.user!.role === 'admin';

	// Week strip
	const weekDays = weekOf(selectedDate);

	const weekQuery = locals.supabase
		.from('visits')
		.select('scheduled_date')
		.gte('scheduled_date', weekDays[0])
		.lte('scheduled_date', weekDays[6]);
	const { data: weekVisits } = await (isAdmin
		? weekQuery
		: weekQuery.eq('technician_id', locals.user!.id));

	const datesWithVisits = new Set(weekVisits?.map((v) => v.scheduled_date) ?? []);
	const weekDates = weekDays.map((date) => ({ date, hasVisits: datesWithVisits.has(date) }));

	// Month calendar dots
	const [sy, sm] = selectedDate.split('-').map(Number);
	const { start: monthStart, end: monthEnd } = monthRange(sy, sm);

	const monthQuery = locals.supabase
		.from('visits')
		.select('scheduled_date, status')
		.gte('scheduled_date', monthStart)
		.lte('scheduled_date', monthEnd);
	const { data: monthVisits } = await (isAdmin
		? monthQuery
		: monthQuery.eq('technician_id', locals.user!.id));

	// Agrupar por fecha: { date -> { total, completed } }
	const monthMap: Record<string, { total: number; completed: number }> = {};
	for (const v of monthVisits ?? []) {
		if (!monthMap[v.scheduled_date]) monthMap[v.scheduled_date] = { total: 0, completed: 0 };
		monthMap[v.scheduled_date].total++;
		if (v.status === 'completed') monthMap[v.scheduled_date].completed++;
	}

	// Visits del día seleccionado
	const visitsQuery = locals.supabase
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
		.order('scheduled_time');

	const result = await (isAdmin ? visitsQuery : visitsQuery.eq('technician_id', locals.user!.id));
	const visitsRaw = result.data ?? [];

	// Backlog
	const backlogQuery = locals.supabase
		.from('visits')
		.select(
			`
    id, status, scheduled_date, scheduled_time, skip_reason, technician_id,
    properties ( id, address, suburb, customers ( id, name ) )
  `
		)
		.in('status', ['pending', 'skipped'])
		.lt('scheduled_date', today)
		.order('scheduled_date');
	const { data: backlogRaw } = await (isAdmin
		? backlogQuery
		: backlogQuery.eq('technician_id', locals.user!.id));

	// Technician names for the day's visits and the backlog (service role bypasses RLS on users)
	const technicianIds = [
		...new Set([...visitsRaw, ...(backlogRaw ?? [])].map((v) => v.technician_id))
	];
	let technicianMap: Record<string, string | null> = {};
	if (technicianIds.length > 0) {
		const { data: techs } = await admin.from('users').select('id, name').in('id', technicianIds);
		technicianMap = Object.fromEntries((techs ?? []).map((t) => [t.id, t.name]));
	}
	const withTechnicianName = <T extends { technician_id: string }>(v: T) => ({
		...v,
		technician_name: technicianMap[v.technician_id] ?? null
	});

	const visits = visitsRaw.map(withTechnicianName);
	const backlog = (backlogRaw ?? []).map(withTechnicianName);

	// Weekly coverage (admin only)

	let weeklyCoverage: {
		date: string;
		dow: number;
		techGroups: {
			techId: string;
			techName: string | null;
			worksThisDay: boolean;
			/** Why this is a conflict (day off but has visits), or null. */
			conflictReason: string | null;
			visits: number;
			suburbs: string[];
		}[];
		unassigned: number;
	}[] = [];
	if (isAdmin) {
		const { data: weekVisitsAll } = await admin
			.from('visits')
			.select(
				`
      id, scheduled_date, technician_id, status,
      properties ( id, address, suburb, lat, lng,
        customers ( name )
      )
    `
			)
			.eq('org_id', locals.user!.org_id)
			.gte('scheduled_date', weekDays[0])
			.lte('scheduled_date', weekDays[6])
			.in('status', ['pending', 'in_progress', 'completed'])
			.order('scheduled_date');

		const { data: allTechs } = await admin
			.from('users')
			.select('id, name, working_days')
			.eq('org_id', locals.user!.org_id)
			.eq('active', true)
			.order('name');

		// Group by day → technician
		weeklyCoverage = weekDays.map((date) => {
			const dow = dayOfWeek(date);
			const dayVisits = (weekVisitsAll ?? []).filter((v) => v.scheduled_date === date);

			const techGroups = (allTechs ?? []).map((tech) => {
				const worksThisDay = worksOnDay(tech.working_days, dow);
				const visits = dayVisits.filter((v) => v.technician_id === tech.id);
				const suburbs = [
					...new Set(visits.map((v) => v.properties?.suburb).filter((s): s is string => !!s))
				];
				return {
					techId: tech.id,
					techName: tech.name,
					worksThisDay,
					conflictReason: visits.length > 0 ? dayOffReason(tech, dow) : null,
					visits: visits.length,
					suburbs
				};
			});

			const unassigned = dayVisits.filter((v) => !v.technician_id).length;

			return { date, dow, techGroups, unassigned };
		});
	}

	// Technicians for reschedule selector (admin only)
	let technicians: { id: string; name: string | null; working_days: number[] | null }[] = [];
	if (isAdmin) {
		const { data: techs } = await admin
			.from('users')
			.select('id, name, working_days')
			.eq('org_id', locals.user!.org_id)
			.eq('active', true)
			.order('name');
		technicians = techs ?? [];
	}

	return {
		visits,
		backlog,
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
