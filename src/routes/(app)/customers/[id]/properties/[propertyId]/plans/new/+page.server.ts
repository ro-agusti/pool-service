// src/routes/(app)/customers/[id]/properties/[propertyId]/plans/new/+page.server.ts
import { redirect, fail } from '@sveltejs/kit'
import { belongsToOrg } from '$lib/server/guards'
import type { Actions, PageServerLoad } from './$types'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'
import { generatePlanVisits } from '$lib/server/visits'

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

    await generatePlanVisits({
      planId: plan.id,
      propertyId: params.propertyId,
      orgId,
      technicianId: technician_id,
      recurrence,
      dayOfWeek: preferred_day_of_week,
      time: preferred_time,
      startDate: start_date
    })

    throw redirect(303, `/customers/${params.id}/properties/${params.propertyId}`)
  }
}
