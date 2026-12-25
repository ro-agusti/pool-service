// src/routes/(app)/settings/team/[userId]/+page.server.ts
import { error, fail, redirect } from '@sveltejs/kit';
import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public';
import type { PageServerLoad, Actions } from './$types';
import { supabaseAdmin as admin } from '$lib/server/supabase-admin';
import { generatePlanVisits, updateVisits } from '$lib/server/visits';
import { todayISO } from '$lib/utils/dates';
import { hasAwayPeriod, memberStatus } from '$lib/utils/availability';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (locals.user?.role !== 'admin') throw redirect(303, '/settings');

	const today = todayISO();

	const { data: member } = await admin
		.from('users')
		.select('id, name, email, role, phone, active, address, working_days, away_from, away_to')
		.eq('id', params.userId)
		.eq('org_id', locals.user!.org_id)
		.single();

	if (!member) throw error(404, 'Team member not found');

	const status = memberStatus(member, today);

	const { data: plans } = await admin
		.from('service_plans')
		.select(
			`
      id, recurrence, preferred_day_of_week, active,
      properties (
        id, address, suburb,
        customers ( id, name )
      )
    `
		)
		.eq('technician_id', params.userId)
		.eq('active', true);

	const { count: pendingVisits } = await admin
		.from('visits')
		.select('*', { count: 'exact', head: true })
		.eq('technician_id', params.userId)
		.eq('status', 'pending')
		.gte('scheduled_date', today);

	return {
		member: { ...member, status, awayPlanned: hasAwayPeriod(member, today) },
		plans: plans ?? [],
		pendingVisits: pendingVisits ?? 0
	};
};

/** True for a 'YYYY-MM-DD' string. */
const isISODate = (value: unknown): value is string =>
	typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Coordinates for an address, or null when Google can't geocode it. */
async function geocode(address: string): Promise<{ lat: number; lng: number } | null> {
	try {
		const res = await fetch(
			`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${PUBLIC_GOOGLE_MAPS_KEY}`
		);
		const data = (await res.json()) as {
			results?: { geometry?: { location?: { lat: number; lng: number } } }[];
		};
		return data.results?.[0]?.geometry?.location ?? null;
	} catch (e) {
		console.error('Geocoding failed:', e);
		return null;
	}
}

export const actions: Actions = {
	updateMember: async ({ request, params }) => {
		const form = await request.formData();
		const name = form.get('name') as string;
		const phone = form.get('phone') as string | null;
		const email = form.get('email') as string;
		const address = form.get('address') as string | null;
		const workingDays = form.getAll('working_days').map(Number);

		// No address clears the home location; an address Google can't place keeps the old one.
		const coords = address ? await geocode(address) : { lat: null, lng: null };

		const { error: updateError } = await admin
			.from('users')
			.update({
				name,
				phone,
				email,
				address,
				...(coords && { lat: coords.lat, lng: coords.lng }),
				working_days: workingDays.length > 0 ? workingDays : [1, 2, 3, 4, 5]
			})
			.eq('id', params.userId);
		if (updateError) return fail(500, { error: 'Could not save the changes.' });

		if (email) {
			const { error: authError } = await admin.auth.admin.updateUserById(params.userId, {
				email
			});
			if (authError)
				return fail(400, { error: `Could not change the login email: ${authError.message}` });
		}
	},

	markAway: async ({ request, params, locals }) => {
		const form = await request.formData();
		const fromDate = form.get('fromDate');
		const toDate = form.get('toDate');
		if (!isISODate(fromDate) || !isISODate(toDate) || fromDate > toDate) {
			return fail(400, { error: 'Choose a start date on or before the end date.' });
		}

		const { error: updateError } = await admin
			.from('users')
			.update({ away_from: fromDate, away_to: toDate })
			.eq('id', params.userId);
		if (updateError) return fail(500, { error: 'Could not save the away period.' });

		// Skip all pending visits in the range
		const { data: visitsToSkip } = await admin
			.from('visits')
			.select('id')
			.eq('technician_id', params.userId)
			.eq('status', 'pending')
			.gte('scheduled_date', fromDate)
			.lte('scheduled_date', toDate);

		await updateVisits(
			locals.user!,
			(visitsToSkip ?? []).map((v) => v.id),
			{ status: 'skipped', skipReason: 'Technician away' },
			`Technician away ${fromDate} to ${toDate}`
		);

		throw redirect(303, `/settings/team/${params.userId}`);
	},

	cancelAway: async ({ params, locals }) => {
		// Get away period before clearing it
		const { data: member } = await admin
			.from('users')
			.select('away_from, away_to')
			.eq('id', params.userId)
			.single();

		// Reactivate skipped visits in the away period
		if (member?.away_from && member?.away_to) {
			const { data: visitsToRestore } = await admin
				.from('visits')
				.select('id')
				.eq('technician_id', params.userId)
				.eq('status', 'skipped')
				.eq('skip_reason', 'Technician away')
				.gte('scheduled_date', member.away_from)
				.lte('scheduled_date', member.away_to);

			await updateVisits(
				locals.user!,
				(visitsToRestore ?? []).map((v) => v.id),
				{ status: 'pending', skipReason: null },
				'Away period cancelled'
			);
		}

		const { error: updateError } = await admin
			.from('users')
			.update({ away_from: null, away_to: null })
			.eq('id', params.userId);
		if (updateError) return fail(500, { error: 'Could not clear the away period.' });

		throw redirect(303, `/settings/team/${params.userId}`);
	},

	deactivate: async ({ params, locals }) => {
		const adminId = locals.user!.id;
		const today = todayISO();

		// Only technicians can be deactivated (the page offers it for them only). This also stops
		// an admin from locking themselves out.
		const { data: member } = await admin
			.from('users')
			.select('role')
			.eq('id', params.userId)
			.single();
		if (!member || member.role === 'admin') {
			return fail(400, { error: 'Admins cannot be deactivated.' });
		}

		const { data: plans } = await admin
			.from('service_plans')
			.select('id, property_id, recurrence, preferred_day_of_week, preferred_time, start_date')
			.eq('technician_id', params.userId)
			.eq('active', true);

		if (plans && plans.length > 0) {
			const { error: plansError } = await admin
				.from('service_plans')
				.update({ technician_id: adminId })
				.eq('technician_id', params.userId)
				.eq('active', true);
			if (plansError) return fail(500, { error: 'Could not reassign the service plans.' });

			for (const plan of plans) {
				const { error: deleteError } = await admin
					.from('visits')
					.delete()
					.eq('service_plan_id', plan.id)
					.eq('status', 'pending')
					.gte('scheduled_date', today);
				if (deleteError) return fail(500, { error: 'Could not regenerate the visits.' });

				await generatePlanVisits({
					planId: plan.id,
					propertyId: plan.property_id,
					orgId: locals.user!.org_id,
					technicianId: adminId,
					recurrence: plan.recurrence,
					dayOfWeek: plan.preferred_day_of_week,
					time: plan.preferred_time,
					startDate: today
				});
			}
		}

		// Upcoming one-off visits (not from a plan) would stay with someone who can't sign in.
		const { data: oneOffs } = await admin
			.from('visits')
			.select('id')
			.eq('technician_id', params.userId)
			.is('service_plan_id', null)
			.eq('status', 'pending')
			.gte('scheduled_date', today);
		await updateVisits(
			locals.user!,
			(oneOffs ?? []).map((v) => v.id),
			{ technicianId: adminId },
			'Technician deactivated'
		);

		const { error: updateError } = await admin
			.from('users')
			.update({ active: false, away_from: null, away_to: null })
			.eq('id', params.userId);
		if (updateError) return fail(500, { error: 'Could not deactivate the account.' });

		const { error: banError } = await admin.auth.admin.updateUserById(params.userId, {
			ban_duration: '876600h'
		});
		if (banError) return fail(500, { error: 'Deactivated, but could not disable the login.' });

		throw redirect(303, '/settings/team');
	},

	reactivate: async ({ params }) => {
		const { error: updateError } = await admin
			.from('users')
			.update({ active: true, away_from: null, away_to: null })
			.eq('id', params.userId);
		if (updateError) return fail(500, { error: 'Could not reactivate the account.' });

		const { error: banError } = await admin.auth.admin.updateUserById(params.userId, {
			ban_duration: 'none'
		});
		if (banError) return fail(500, { error: 'Reactivated, but could not re-enable the login.' });

		throw redirect(303, `/settings/team/${params.userId}`);
	}
};
