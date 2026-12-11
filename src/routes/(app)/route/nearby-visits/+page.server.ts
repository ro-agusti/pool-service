import type { PageServerLoad, Actions } from './$types'
import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public'
import { fail, redirect } from '@sveltejs/kit'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'
import { updateVisit } from '$lib/server/visits'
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

  const validTodayVisits = (todayVisits ?? []).filter((v) => v.properties?.lat && v.properties?.lng)
  const todayCoords = validTodayVisits.flatMap(({ properties: { lat, lng } }) =>
    lat && lng ? [{ lat, lng }] : []
  )

  // Centroide de las visitas del día
  let centerLat: number | null = null
  let centerLng: number | null = null

  if (todayCoords.length > 0) {
    centerLat = todayCoords.reduce((s, c) => s + c.lat, 0) / todayCoords.length
    centerLng = todayCoords.reduce((s, c) => s + c.lng, 0) / todayCoords.length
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
    .flatMap((v) => {
      const { lat, lng } = v.properties
      if (!lat || !lng) return []
      const distanceKm = centerLat && centerLng
        ? Math.round(haversineKm(centerLat, centerLng, lat, lng) * 10) / 10
        : null
      return [{ ...v, distanceKm }]
    })
    .filter((v) => v.distanceKm === null || v.distanceKm <= radiusKm)
    .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))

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

    const updated = await updateVisit(
      locals.user!,
      visitId,
      { scheduledDate: toDate },
      'Moved to route day via nearby visits'
    )
    if (!updated) return fail(404, { error: 'Visit not found' })

    throw redirect(303, `/route/nearby-visits?date=${toDate}`)
  }
}