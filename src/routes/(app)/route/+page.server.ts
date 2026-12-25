import type { PageServerLoad, Actions } from './$types';
import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public';
import { error, redirect } from '@sveltejs/kit';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { technicianNames } from '$lib/server/technicians';
import type { Tables } from '$lib/database';
import { PLAN_TIME_SLOTS } from '$lib/constants';
import { nowMinutes, todayISO, weekOf } from '$lib/utils/dates';

export const load: PageServerLoad = async ({ locals, url }) => {
	const today = todayISO();
	const selectedDate = url.searchParams.get('date') ?? today;

	const weekDays = weekOf(selectedDate);

	const weekQuery = locals.supabase
		.from('visits')
		.select('scheduled_date')
		.gte('scheduled_date', weekDays[0])
		.lte('scheduled_date', weekDays[6]);
	const { data: weekVisits } = await weekQuery.eq('technician_id', locals.user!.id);

	const weekDates = weekDays.map((date) => ({
		date,
		hasVisits: (weekVisits ?? []).some((v) => v.scheduled_date === date)
	}));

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

	// Ambos roles ven solo sus propias visitas en esta página
	const { data: result } = await visitsQuery.eq('technician_id', locals.user!.id);
	const visitsRaw = result ?? [];

	const technicianMap = await technicianNames(
		locals.user!.org_id,
		visitsRaw.map((v) => v.technician_id)
	);

	const visits = visitsRaw.map((v) => ({
		...v,
		technician_name: technicianMap[v.technician_id] ?? null
	}));

	const backlogQuery = locals.supabase
		.from('visits')
		.select(
			`
      id, status, scheduled_date,
      properties ( id, address, suburb, lat, lng, customers ( name ) )
    `
		)
		.in('status', ['pending', 'skipped'])
		.lt('scheduled_date', selectedDate)
		.order('scheduled_date');
	const { data: backlogRaw } = await backlogQuery.eq('technician_id', locals.user!.id);
	const backlog = (backlogRaw ?? []).filter((v) => v.properties?.lat && v.properties?.lng);

	// Every user (admin or technician) sees their own optimized route for the day
	const { data: route } = await admin
		.from('routes')
		.select('id, status, optimized_at, date, origin_lat, origin_lng')
		.eq('date', selectedDate)
		.eq('technician_id', locals.user!.id)
		.maybeSingle();

	// org-scope-ok: `route` is the signed-in user's own, found just above
	const { data: routeVisits } = route
		? await admin
				.from('route_visits')
				.select(
					`
      id, position, estimated_arrival, estimated_travel_mins, estimated_distance_meters, visit_id,
      visits (
        id, status, scheduled_time,
        properties (
          id, address, suburb, lat, lng,
          customers ( id, name, phone )
        )
      )
    `
				)
				.eq('route_id', route.id)
				.order('position')
		: { data: [] };

	return {
		visits,
		backlog,
		route,
		routeVisits: routeVisits ?? [],
		selectedDate,
		today,
		weekDates
	};
};

export const actions: Actions = {
	optimizeRoute: async ({ request, locals }) => {
		const form = await request.formData();
		const selectedDate = form.get('date') as string;
		const visitIds = JSON.parse(form.get('visitIds') as string) as string[];
		const originLat = form.get('originLat') ? Number(form.get('originLat')) : null;
		const originLng = form.get('originLng') ? Number(form.get('originLng')) : null;

		if (visitIds.length === 0) throw redirect(303, `/route?date=${selectedDate}`);

		const { data: visits } = await admin
			.from('visits')
			.select('id, scheduled_time, properties(address, suburb, lat, lng)')
			.eq('org_id', locals.user!.org_id)
			.in('id', visitIds);

		const validVisits = (visits ?? []).filter((v) => v.properties?.lat && v.properties?.lng);

		if (validVisits.length < 2) {
			await saveRoute(
				locals.user!,
				selectedDate,
				validVisits.map((v, i) => ({
					visit_id: v.id,
					position: i + 1,
					estimated_arrival: null,
					estimated_travel_mins: null,
					estimated_distance_meters: null
				})),
				originLat,
				originLng
			);
			throw redirect(303, `/route?date=${selectedDate}`);
		}

		try {
			const hasOrigin = !!(originLat && originLng);

			const apiOrigin = hasOrigin
				? { latLng: { latitude: originLat!, longitude: originLng! } }
				: {
						latLng: {
							latitude: validVisits[0].properties.lat,
							longitude: validVisits[0].properties.lng
						}
					};

			// Same as origin so Google can freely reorder all visits
			const apiDestination = apiOrigin;

			// All visits as intermediates
			const apiIntermediates = (hasOrigin ? validVisits : validVisits.slice(1)).map((v) => ({
				location: { latLng: { latitude: v.properties.lat, longitude: v.properties.lng } }
			}));

			const res = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-Goog-Api-Key': PUBLIC_GOOGLE_MAPS_KEY,
					'X-Goog-FieldMask':
						'routes.optimizedIntermediateWaypointIndex,routes.legs.duration,routes.legs.distanceMeters'
				},
				body: JSON.stringify({
					origin: { location: apiOrigin },
					destination: { location: apiDestination },
					intermediates: apiIntermediates,
					travelMode: 'DRIVE',
					optimizeWaypointOrder: true
				})
			});

			const apiData = await res.json();
			const apiRoute = apiData.routes?.[0];
			const optimizedOrder: number[] = apiRoute?.optimizedIntermediateWaypointIndex ?? [];
			const legs: { duration?: string; distanceMeters?: number }[] = apiRoute?.legs ?? [];

			const intermediateVisits = hasOrigin ? validVisits : validVisits.slice(1);
			const reordered = [
				...(hasOrigin ? [] : [validVisits[0]]),
				...optimizedOrder.map((i: number) => intermediateVisits[i])
			].filter(Boolean);

			let currentMins = routeStartMinutes(
				selectedDate,
				validVisits.map((v) => v.scheduled_time)
			);

			// legs[0] runs from the origin to the first intermediate. Without an origin the first
			// visit is the starting point, so it has no leg and visit i arrives via legs[i - 1].
			const routeVisitsData = reordered.map((v, i) => {
				const leg = hasOrigin ? legs[i] : legs[i - 1];
				const durStr = leg?.duration ?? '0s';
				const distMeters = leg?.distanceMeters ?? 0;
				const travelSecs = parseInt(durStr.replace('s', ''));
				const travelMins = Math.round(travelSecs / 60);
				currentMins += travelMins;
				const h = Math.floor(currentMins / 60) % 24;
				const m = currentMins % 60;
				const arrival = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
				return {
					visit_id: v.id,
					position: i + 1,
					estimated_arrival: arrival,
					estimated_travel_mins: travelMins,
					estimated_distance_meters: distMeters
				};
			});

			await saveRoute(locals.user!, selectedDate, routeVisitsData, originLat, originLng);
		} catch (e) {
			console.error('Routes API error:', e);
			await saveRoute(
				locals.user!,
				selectedDate,
				validVisits.map((v, i) => ({
					visit_id: v.id,
					position: i + 1,
					estimated_arrival: null,
					estimated_travel_mins: null,
					estimated_distance_meters: null
				})),
				originLat,
				originLng
			);
		}

		throw redirect(303, `/route?date=${selectedDate}`);
	}
};

type RouteVisitInput = Pick<
	Tables<'route_visits'>,
	| 'visit_id'
	| 'position'
	| 'estimated_arrival'
	| 'estimated_travel_mins'
	| 'estimated_distance_meters'
>;

async function saveRoute(
	user: { id: string; org_id: string },
	date: string,
	routeVisits: RouteVisitInput[],
	originLat: number | null,
	originLng: number | null
) {
	// org-scope-ok: saveRoute only gets locals.user, so these are its own routes
	const { data: existing } = await admin
		.from('routes')
		.select('id')
		.eq('date', date)
		.eq('technician_id', user.id)
		.maybeSingle();

	if (existing) {
		// org-scope-ok: `existing` is the user's own route, found just above
		const { error: stopsError } = await admin
			.from('route_visits')
			.delete()
			.eq('route_id', existing.id);
		if (stopsError) error(500, 'Could not replace the route');
		// org-scope-ok: `existing` is the user's own route, found just above
		const { error: routeError } = await admin.from('routes').delete().eq('id', existing.id);
		if (routeError) error(500, 'Could not replace the route');
	}

	const { data: route, error: insertError } = await admin
		.from('routes')
		.insert({
			org_id: user.org_id,
			technician_id: user.id,
			date,
			status: 'active',
			optimized_at: new Date().toISOString(),
			origin_lat: originLat,
			origin_lng: originLng
		})
		.select('id')
		.single();

	if (insertError || !route) error(500, 'Could not save the route');

	if (routeVisits.length > 0) {
		// org-scope-ok: `route` was just inserted with user.org_id
		const { error: stopsError } = await admin
			.from('route_visits')
			.insert(routeVisits.map((rv) => ({ ...rv, route_id: route.id })));
		if (stopsError) error(500, 'Could not save the route stops');
	}
}

/**
 * Minutes since midnight the day's ETAs count from. Today it's now in Sydney (the server's clock is
 * usually UTC). Any other day it's the earliest booked time, or the first bookable slot.
 */
function routeStartMinutes(date: string, times: (string | null)[]): number {
	if (date === todayISO()) return nowMinutes();
	const booked = times
		.filter((t): t is string => !!t)
		.map((t) => {
			const [h, m] = t.slice(0, 5).split(':').map(Number);
			return h * 60 + m;
		});
	if (booked.length > 0) return Math.min(...booked);
	const [h, m] = PLAN_TIME_SLOTS[0].split(':').map(Number);
	return h * 60 + m;
}
