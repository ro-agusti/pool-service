import type { PageServerLoad, Actions } from './$types'
import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public'
import { fail, redirect } from '@sveltejs/kit'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'
import { todayISO, addDays } from '$lib/utils/dates'

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat/2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng/2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const today = todayISO()
  const selectedDate = url.searchParams.get('date') ?? today
  const radiusKm = 20

  // Visitas del día seleccionado (grises en el mapa)
  const { data: todayVisits } = await locals.supabase
    .from('visits')
    .select(`
      id, status, scheduled_time,
      properties ( id, address, suburb, lat, lng, customers ( name ) )
    `)
    .eq('scheduled_date', selectedDate)
    .eq('technician_id', locals.user!.id)
    .not('status', 'in', '("completed","cancelled")')
    .order('scheduled_time')

  const validTodayVisits = (todayVisits ?? []).filter((v: any) => v.properties?.lat && v.properties?.lng)

  // Centroide de las visitas del día
  let centerLat: number | null = null
  let centerLng: number | null = null

  if (validTodayVisits.length > 0) {
    centerLat = validTodayVisits.reduce((s: number, v: any) => s + v.properties.lat, 0) / validTodayVisits.length
    centerLng = validTodayVisits.reduce((s: number, v: any) => s + v.properties.lng, 0) / validTodayVisits.length
  }

  // Visitas de los próximos 3 días
  const futureDates = [1, 2, 3].map(i => addDays(selectedDate, i))

  const { data: futureVisits } = await locals.supabase
    .from('visits')
    .select(`
      id, scheduled_date, status,
      properties ( id, address, suburb, lat, lng, customers ( name ) )
    `)
    .in('scheduled_date', futureDates)
    .eq('technician_id', locals.user!.id)
    .eq('status', 'pending')

  // Filtrar por radio si hay centroide
  const nearbyVisits = (futureVisits ?? [])
    .filter((v: any) => v.properties?.lat && v.properties?.lng)
    .map((v: any) => {
      const dist = centerLat && centerLng
        ? Math.round(haversineKm(centerLat, centerLng, v.properties.lat, v.properties.lng) * 10) / 10
        : null
      return { ...v, distanceKm: dist }
    })
    .filter((v: any) => v.distanceKm === null || v.distanceKm <= radiusKm)
    .sort((a: any, b: any) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))

  return {
    selectedDate,
    today,
    todayVisits: validTodayVisits,
    nearbyVisits,
    centerLat,
    centerLng,
    googleMapsKey: PUBLIC_GOOGLE_MAPS_KEY
  }
}

export const actions: Actions = {
  moveToDay: async ({ request, locals }) => {
    const form = await request.formData()
    const visitId    = form.get('visitId') as string
    const toDate     = form.get('toDate') as string
    const fromDate   = form.get('fromDate') as string


    const { data: updated } = await admin
      .from('visits')
      .update({ scheduled_date: toDate })
      .eq('id', visitId)
      .eq('org_id', locals.user!.org_id)
      .select('id')
    if (!updated?.length) return fail(404, { error: 'Visit not found' })

    await admin.from('visit_logs').insert({
      visit_id: visitId,
      org_id: locals.user!.org_id,
      changed_by: locals.user!.id,
      old_date: fromDate,
      new_date: toDate,
      reason: 'Moved to route day via nearby visits'
    })

    throw redirect(303, `/route/nearby-visits?date=${toDate}`)
  }
}