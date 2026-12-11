// src/routes/(app)/customers/[id]/properties/[propertyId]/plans/[planId]/edit/+page.server.ts
import { redirect, fail, error } from '@sveltejs/kit'
import { belongsToOrg } from '$lib/server/guards'
import type { Actions, PageServerLoad } from './$types'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'
import { generatePlanVisits } from '$lib/server/visits'
import { todayISO } from '$lib/utils/dates'

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat/2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng/2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const load: PageServerLoad = async ({ locals, params }) => {

  const { data: plan } = await locals.supabase
    .from('service_plans')
    .select('*')
    .eq('id', params.planId)
    .single()

  if (!plan) throw error(404, 'Plan not found')

  const { data: property } = await locals.supabase
    .from('properties')
    .select('id, address, lat, lng, org_id, customers(id, name)')
    .eq('id', params.propertyId)
    .single()

  const { data: rawTechs } = await admin
    .from('users')
    .select('id, name, lat, lng, address')
    .eq('org_id', locals.user!.org_id)
    .eq('active', true)
    .order('name')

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

  return { plan, property, customer: property?.customers, technicians }
}

export const actions: Actions = {
  // params.planId / params.propertyId are verified to belong to the user's org in hooks.server.ts
  update: async ({ request, params, locals }) => {
    const orgId = locals.user!.org_id
    const form = await request.formData()
    const recurrence            = form.get('recurrence') as string
    const preferred_day_of_week = Number(form.get('preferred_day_of_week'))
    const preferred_time        = form.get('preferred_time') as string
    const technician_id         = form.get('technician_id') as string
    const active                = form.get('active') === 'true'
    const notes                 = form.get('notes') as string | null
    const pool_equipment = {
      pump:        form.get('pump') as string || null,
      filter:      form.get('filter') as string || null,
      chlorinator: form.get('chlorinator') as string || null,
    }

    if (!(await belongsToOrg('users', technician_id, orgId))) {
      return fail(400, { error: 'Invalid technician' })
    }


    const { error: err } = await admin
      .from('service_plans')
      .update({ recurrence, preferred_day_of_week, preferred_time, active, notes, pool_equipment, technician_id })
      .eq('id', params.planId)
      .eq('org_id', orgId)

    if (err) return fail(400, { error: err.message })

    const todayStr = todayISO()

    await admin
      .from('visits')
      .delete()
      .eq('service_plan_id', params.planId)
      .eq('status', 'pending')
      .gte('scheduled_date', todayStr)

    if (active) {
      const { data: currentPlan } = await admin
        .from('service_plans')
        .select('start_date')
        .eq('id', params.planId)
        .single()

      if (currentPlan) {
        await generatePlanVisits({
          planId: params.planId,
          propertyId: params.propertyId,
          orgId,
          technicianId: technician_id,
          recurrence,
          dayOfWeek: preferred_day_of_week,
          time: preferred_time,
          startDate: currentPlan.start_date
        })
      }
    }

    throw redirect(303, `/customers/${params.id}/properties/${params.propertyId}`)
  },

  delete: async ({ params, locals }) => {
    const todayStr = todayISO()

    await admin
      .from('visits')
      .delete()
      .eq('service_plan_id', params.planId)
      .eq('status', 'pending')
      .gte('scheduled_date', todayStr)

    await admin.from('service_plans').delete().eq('id', params.planId).eq('org_id', locals.user!.org_id)

    throw redirect(303, `/customers/${params.id}/properties/${params.propertyId}`)
  }
}
