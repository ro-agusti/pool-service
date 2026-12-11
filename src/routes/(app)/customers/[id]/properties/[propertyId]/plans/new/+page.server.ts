// src/routes/(app)/customers/[id]/properties/[propertyId]/plans/new/+page.server.ts
import { redirect, fail } from '@sveltejs/kit'
import { createClient } from '@supabase/supabase-js'
import { PUBLIC_SUPABASE_URL } from '$env/static/public'
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private'
import { belongsToOrg } from '$lib/server/guards'
import type { Actions, PageServerLoad } from './$types'

// Haversine distance in km between two lat/lng points
function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat/2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng/2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const load: PageServerLoad = async ({ locals, params }) => {
  const admin = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  const { data: property } = await locals.supabase
    .from('properties')
    .select('id, address, lat, lng, org_id, customers(id, name)')
    .eq('id', params.propertyId)
    .single()

  const { data: rawTechs } = await admin
    .from('users')
    .select('id, name, lat, lng, address')
    .eq('org_id', property?.org_id)
    .eq('active', true)

  // Sort by distance to property if property has coordinates
  const technicians = (rawTechs ?? []).map((t: any) => {
    let distanceKm: number | null = null
    if (property?.lat && property?.lng && t.lat && t.lng) {
      distanceKm = Math.round(haversine(property.lat, property.lng, t.lat, t.lng))
    }
    return { ...t, distanceKm }
  }).sort((a: any, b: any) => {
    if (a.distanceKm === null) return 1
    if (b.distanceKm === null) return -1
    return a.distanceKm - b.distanceKm
  })

  return { property, customer: property?.customers, technicians }
}

export const actions: Actions = {
  default: async ({ request, params, locals }) => {
    const form = await request.formData()
    const recurrence            = form.get('recurrence') as string
    const preferred_day_of_week = Number(form.get('preferred_day_of_week'))
    const preferred_time        = form.get('preferred_time') as string
    const start_date            = form.get('start_date') as string
    const technician_id         = form.get('technician_id') as string
    const notes                 = form.get('notes') as string | null
    const pool_equipment = {
      pump:        form.get('pump') as string || null,
      filter:      form.get('filter') as string || null,
      chlorinator: form.get('chlorinator') as string || null,
    }

    // params.propertyId is verified to belong to the user's org in hooks.server.ts
    const orgId = locals.user!.org_id
    if (!(await belongsToOrg('users', technician_id, orgId))) {
      return fail(400, { error: 'Invalid technician' })
    }

    const admin = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

    const { data: plan, error } = await admin
      .from('service_plans')
      .insert({
        org_id: orgId,
        property_id: params.propertyId,
        technician_id,
        recurrence,
        preferred_day_of_week,
        preferred_time,
        start_date,
        notes,
        pool_equipment,
        active: true
      })
      .select('id')
      .single()

    if (error) return fail(400, { error: error.message })

    await generateVisits(
      plan.id, params.propertyId, orgId,
      technician_id, recurrence, preferred_day_of_week,
      preferred_time, start_date, admin
    )

    throw redirect(303, `/customers/${params.id}/properties/${params.propertyId}`)
  }
}

// ─── Helpers ───────────────────────────────────────────────

function dowOf(y: number, m: number, d: number): number {
  const t = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4]
  const yr = m < 3 ? y - 1 : y
  const dow = (yr + Math.floor(yr/4) - Math.floor(yr/100) + Math.floor(yr/400) + t[m-1] + d) % 7
  return (dow + 6) % 7
}

function addDays(y: number, m: number, d: number, days: number): [number, number, number] {
  const months = [0,31,28,31,30,31,30,31,31,30,31,30,31]
  const isLeap = (yr: number) => yr % 4 === 0 && (yr % 100 !== 0 || yr % 400 === 0)
  d += days
  while (true) {
    const dim = months[m] + (m === 2 && isLeap(y) ? 1 : 0)
    if (d <= dim) break
    d -= dim; m++
    if (m > 12) { m = 1; y++ }
  }
  return [y, m, d]
}

function toStr(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`
}

function compareDate(ay: number, am: number, ad: number, by: number, bm: number, bd: number): number {
  if (ay !== by) return ay - by
  if (am !== bm) return am - bm
  return ad - bd
}

async function generateVisits(
  planId: string, propertyId: string, orgId: string,
  technicianId: string, recurrence: string, targetDow: number,
  time: string, startDate: string, admin: any
) {
  const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' })
  const [ty, tm, td] = todayStr.split('-').map(Number)
  const [ly, lm, ld] = addDays(ty, tm, td, 42)
  const [sy, sm, sd] = startDate.split('-').map(Number)
  let [cy, cm, cd] = compareDate(sy, sm, sd, ty, tm, td) >= 0 ? [sy, sm, sd] : [ty, tm, td]
  const offset = (targetDow - dowOf(cy, cm, cd) + 7) % 7
  if (offset > 0) [cy, cm, cd] = addDays(cy, cm, cd, offset)
  if (compareDate(cy, cm, cd, ly, lm, ld) > 0) return
  const intervalDays = recurrence === 'weekly' ? 7 : recurrence === 'fortnightly' ? 14 : 28
  const visits: any[] = []
  while (compareDate(cy, cm, cd, ly, lm, ld) <= 0) {
    visits.push({
      org_id: orgId, property_id: propertyId, service_plan_id: planId,
      technician_id: technicianId, type: 'recurring',
      scheduled_date: toStr(cy, cm, cd), scheduled_time: time, status: 'pending'
    })
    ;[cy, cm, cd] = addDays(cy, cm, cd, intervalDays)
  }
  if (visits.length > 0) await admin.from('visits').insert(visits)
}