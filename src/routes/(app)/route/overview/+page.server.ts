import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { technicianNames } from '$lib/server/technicians';
import { todayISO, weekOf } from '$lib/utils/dates';

export const load: PageServerLoad = async ({ locals, url }) => {
	if (locals.user?.role !== 'admin') throw redirect(303, '/route');

	const today = todayISO();
	const selectedDate = url.searchParams.get('date') ?? today;

	// All visits for this date across all technicians
	const { data: visitsRaw } = await admin
		.from('visits')
		.select(
			`
      id, status, scheduled_time, technician_id,
      properties (
        id, address, suburb, lat, lng,
        customers ( id, name )
      )
    `
		)
		.eq('scheduled_date', selectedDate)
		.eq('org_id', locals.user!.org_id)
		.order('scheduled_time');

	const visits = (visitsRaw ?? []).filter((v) => v.properties?.lat && v.properties?.lng);

	// Get all technician names
	const technicianMap = await technicianNames(
		locals.user!.org_id,
		visits.map((v) => v.technician_id)
	);
	const technicians = Object.entries(technicianMap).map(([id, name]) => ({ id, name }));

	const visitsWithTech = visits.map((v) => ({
		...v,
		technician_name: technicianMap[v.technician_id] ?? 'Unassigned'
	}));

	// Week strip

	const weekDays = weekOf(selectedDate);

	const { data: weekVisits } = await admin
		.from('visits')
		.select('scheduled_date')
		.eq('org_id', locals.user!.org_id)
		.gte('scheduled_date', weekDays[0])
		.lte('scheduled_date', weekDays[6]);

	const weekDates = weekDays.map((date) => ({
		date,
		hasVisits: (weekVisits ?? []).some((v) => v.scheduled_date === date)
	}));

	return {
		visits: visitsWithTech,
		technicians,
		selectedDate,
		today,
		weekDates
	};
};
