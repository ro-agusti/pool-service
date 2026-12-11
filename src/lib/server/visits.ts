import { supabaseAdmin } from './supabase-admin'
import { addDays, dayOfWeek, todayISO } from '$lib/utils/dates'

/** How far ahead recurring visits are generated. Keep in sync with supabase/functions/extend-visits. */
export const VISIT_HORIZON_DAYS = 42

const INTERVAL_DAYS: Record<string, number> = { weekly: 7, fortnightly: 14, monthly: 28 }

export interface PlanVisitsInput {
  planId: string
  propertyId: string
  orgId: string
  technicianId: string
  recurrence: string
  /** Monday = 0 … Sunday = 6 */
  dayOfWeek: number
  time: string
  /** 'YYYY-MM-DD'; generation starts at the later of this and today. */
  startDate: string
}

/**
 * Inserts the pending recurring visits of a service plan, from
 * max(startDate, today) up to today + VISIT_HORIZON_DAYS.
 */
export async function generatePlanVisits(plan: PlanVisitsInput) {
  const today = todayISO()
  const horizon = addDays(today, VISIT_HORIZON_DAYS)
  const interval = INTERVAL_DAYS[plan.recurrence] ?? 28

  const from = plan.startDate > today ? plan.startDate : today
  let date = addDays(from, (plan.dayOfWeek - dayOfWeek(from) + 7) % 7)

  const visits = []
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
    })
    date = addDays(date, interval)
  }

  if (visits.length > 0) await supabaseAdmin.from('visits').insert(visits)
}
