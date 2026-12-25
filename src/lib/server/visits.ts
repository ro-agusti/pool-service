import { error } from '@sveltejs/kit';
import { supabaseAdmin } from './supabase-admin';
import { addDays, dayOfWeek, todayISO } from '$lib/utils/dates';
import type { VisitStatus } from '$lib/constants';

export type { VisitStatus };

export interface VisitChanges {
	status?: VisitStatus;
	scheduledDate?: string;
	technicianId?: string;
	skipReason?: string | null;
}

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

export async function updateVisit(
	actor: Actor,
	visitId: string,
	changes: VisitChanges,
	reason?: string | ((before: VisitSnapshot) => string)
): Promise<boolean> {
	return (await updateVisits(actor, [visitId], changes, reason)).length > 0;
}

export const VISIT_HORIZON_DAYS = 42;

const INTERVAL_DAYS: Record<string, number> = { weekly: 7, fortnightly: 14, monthly: 28 };

export interface PlanVisitsInput {
	planId: string;
	propertyId: string;
	orgId: string;
	technicianId: string;
	recurrence: string;
	dayOfWeek: number;
	time: string;
	startDate: string;
}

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
	const { error: insertError } = await supabaseAdmin.from('visits').insert(visits);
	if (insertError) error(500, 'Could not create the plan visits');
}

export interface PlanSchedule {
	id: string;
	property_id: string;
	technician_id: string;
	recurrence: string;
	preferred_day_of_week: number;
	preferred_time: string;
	start_date: string;
}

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
