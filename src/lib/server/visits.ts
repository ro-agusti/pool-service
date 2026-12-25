import { error } from '@sveltejs/kit';
import { supabaseAdmin } from './supabase-admin';
import { addDays, dayOfWeek, todayISO } from '$lib/utils/dates';
import type { VisitStatus } from '$lib/constants';

// ── Status changes ───────────────────────────────────────────────────────────

export type { VisitStatus };

export interface VisitChanges {
	status?: VisitStatus;
	scheduledDate?: string;
	technicianId?: string;
	skipReason?: string | null;
}

/** A visit's values before the change, available to build the log reason. */
export interface VisitSnapshot {
	id: string;
	status: VisitStatus;
	scheduled_date: string;
	technician_id: string | null;
}

interface Actor {
	id: string;
	org_id: string;
	role: string;
}

/**
 * Applies `changes` to the given visits of the actor's org and writes one
 * visit_logs row per visit with the real previous status/date.
 * Ids that don't exist or belong to another org are ignored, and so are visits not
 * assigned to the actor when the actor isn't an admin. Only admins can change the
 * technician. Returns the ids that were updated.
 */
export async function updateVisits(
	actor: Actor,
	visitIds: string[],
	changes: VisitChanges,
	reason?: string | ((before: VisitSnapshot) => string)
): Promise<string[]> {
	if (visitIds.length === 0) return [];
	const isAdmin = actor.role === 'admin';
	if (!isAdmin && changes.technicianId !== undefined && changes.technicianId !== actor.id) {
		return [];
	}

	const query = supabaseAdmin
		.from('visits')
		.select('id, status, scheduled_date, technician_id')
		.eq('org_id', actor.org_id)
		.in('id', visitIds);
	const { data: before, error: readError } = await (isAdmin
		? query
		: query.eq('technician_id', actor.id));
	if (readError) error(500, 'Could not load visits');
	if (!before?.length) return [];

	const ids = before.map((v) => v.id);

	const { error: updateError } = await supabaseAdmin
		.from('visits')
		.update({
			...(changes.status !== undefined && { status: changes.status }),
			...(changes.scheduledDate !== undefined && { scheduled_date: changes.scheduledDate }),
			...(changes.technicianId !== undefined && { technician_id: changes.technicianId }),
			...(changes.skipReason !== undefined && { skip_reason: changes.skipReason })
		})
		.eq('org_id', actor.org_id)
		.in('id', ids);
	if (updateError) error(500, 'Could not update visits');

	const { error: logError } = await supabaseAdmin.from('visit_logs').insert(
		(before as VisitSnapshot[]).map((v) => ({
			visit_id: v.id,
			org_id: actor.org_id,
			changed_by: actor.id,
			old_status: v.status,
			new_status: changes.status ?? v.status,
			...(changes.scheduledDate !== undefined && {
				old_date: v.scheduled_date,
				new_date: changes.scheduledDate
			}),
			reason: typeof reason === 'function' ? reason(v) : reason
		}))
	);
	if (logError) error(500, 'Visits were updated, but the change could not be logged');

	return ids;
}

/** Single-visit version of updateVisits. Returns false if the visit wasn't found in the actor's org. */
export async function updateVisit(
	actor: Actor,
	visitId: string,
	changes: VisitChanges,
	reason?: string | ((before: VisitSnapshot) => string)
): Promise<boolean> {
	return (await updateVisits(actor, [visitId], changes, reason)).length > 0;
}

// ── Recurring visit generation ───────────────────────────────────────────────

/** How far ahead recurring visits are generated. Keep in sync with supabase/functions/extend-visits. */
export const VISIT_HORIZON_DAYS = 42;

const INTERVAL_DAYS: Record<string, number> = { weekly: 7, fortnightly: 14, monthly: 28 };

export interface PlanVisitsInput {
	planId: string;
	propertyId: string;
	orgId: string;
	technicianId: string;
	recurrence: string;
	/** Monday = 0 … Sunday = 6 */
	dayOfWeek: number;
	time: string;
	/** 'YYYY-MM-DD'; generation starts at the later of this and today. */
	startDate: string;
}

/**
 * Inserts the pending recurring visits of a service plan, from
 * max(startDate, today) up to today + VISIT_HORIZON_DAYS.
 */
export async function generatePlanVisits(plan: PlanVisitsInput) {
	const today = todayISO();
	const horizon = addDays(today, VISIT_HORIZON_DAYS);
	const interval = INTERVAL_DAYS[plan.recurrence] ?? 28;

	const from = plan.startDate > today ? plan.startDate : today;
	let date = addDays(from, (plan.dayOfWeek - dayOfWeek(from) + 7) % 7);

	const visits = [];
	while (date <= horizon) {
		visits.push({
			org_id: plan.orgId,
			property_id: plan.propertyId,
			service_plan_id: plan.planId,
			technician_id: plan.technicianId,
			type: 'recurring',
			scheduled_date: date,
			scheduled_time: plan.time,
			status: 'pending'
		});
		date = addDays(date, interval);
	}

	if (visits.length === 0) return;
	// org-scope-ok: every row carries plan.orgId (built above)
	const { error: insertError } = await supabaseAdmin.from('visits').insert(visits);
	if (insertError) error(500, 'Could not create the plan visits');
}

// ── Plan changes ─────────────────────────────────────────────────────────────

/** The plan columns needed to rebuild its schedule. */
export interface PlanSchedule {
	id: string;
	property_id: string;
	technician_id: string;
	recurrence: string;
	preferred_day_of_week: number;
	preferred_time: string;
	start_date: string;
}

/** Deletes the plan's pending visits from today on. Past and non-pending visits stay. */
export async function deleteUpcomingPlanVisits(planId: string, orgId: string) {
	const { error: deleteError } = await supabaseAdmin
		.from('visits')
		.delete()
		.eq('service_plan_id', planId)
		.eq('org_id', orgId)
		.eq('status', 'pending')
		.gte('scheduled_date', todayISO());
	if (deleteError) error(500, 'Could not remove the plan’s upcoming visits');
}

/**
 * Replaces the plan's upcoming pending visits with a fresh schedule from its day, time and
 * recurrence. Use it when one of those changes: hand-made changes to those visits are lost.
 * For a technician-only change use `moveUpcomingPlanVisits`, which keeps them.
 */
export async function regeneratePlanVisits(plan: PlanSchedule, orgId: string) {
	await deleteUpcomingPlanVisits(plan.id, orgId);
	await generatePlanVisits({
		planId: plan.id,
		propertyId: plan.property_id,
		orgId,
		technicianId: plan.technician_id,
		recurrence: plan.recurrence,
		dayOfWeek: plan.preferred_day_of_week,
		time: plan.preferred_time,
		startDate: plan.start_date
	});
}

/**
 * Moves the plan's upcoming pending visits from `fromTechId` to `toTechId`, logging each
 * change. Visits keep their date, including ones rescheduled by hand; visits someone already
 * gave to another technician stay with them.
 */
export async function moveUpcomingPlanVisits(
	actor: Actor,
	planId: string,
	fromTechId: string,
	toTechId: string,
	reason: string
) {
	if (fromTechId === toTechId) return;
	const { data: visits, error: readError } = await supabaseAdmin
		.from('visits')
		.select('id')
		.eq('service_plan_id', planId)
		.eq('org_id', actor.org_id)
		.eq('technician_id', fromTechId)
		.eq('status', 'pending')
		.gte('scheduled_date', todayISO());
	if (readError) error(500, 'Could not load the plan’s visits');
	await updateVisits(
		actor,
		(visits ?? []).map((v) => v.id),
		{ technicianId: toTechId },
		reason
	);
}

/**
 * Gives an active plan, and its upcoming visits, to another technician. The caller checks
 * that `technicianId` belongs to the org. Returns false if the plan isn't in the actor's org.
 */
export async function reassignPlan(
	actor: Actor,
	planId: string,
	technicianId: string,
	reason = 'Plan reassigned'
): Promise<boolean> {
	const { data: plan, error: readError } = await supabaseAdmin
		.from('service_plans')
		.select('technician_id')
		.eq('id', planId)
		.eq('org_id', actor.org_id)
		.maybeSingle();
	if (readError) error(500, 'Could not load the plan');
	if (!plan) return false;

	const { error: updateError } = await supabaseAdmin
		.from('service_plans')
		.update({ technician_id: technicianId })
		.eq('id', planId)
		.eq('org_id', actor.org_id);
	if (updateError) error(500, 'Could not reassign the plan');

	await moveUpcomingPlanVisits(actor, planId, plan.technician_id, technicianId, reason);
	return true;
}
