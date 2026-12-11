import type { PageServerLoad } from './$types'
import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public'
import { redirect } from '@sveltejs/kit'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'
import { todayISO, weekOf } from '$lib/utils/dates'

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.user?.role !== 'admin') throw redirect(303, '/route')

  const today = todayISO()
  const selectedDate = url.searchParams.get('date') ?? today


  // All visits for this date across all technicians
  const { data: visitsRaw } = await admin
    .from('visits')
    .select(`
      id, status, scheduled_time, technician_id,
      properties (
        id, address, suburb, lat, lng,
        customers ( id, name )
      )
    `)
    .eq('scheduled_date', selectedDate)
    .eq('org_id', locals.user!.org_id)
    .order('scheduled_time')

  const visits = (visitsRaw ?? []).filter((v: any) => v.properties?.lat && v.properties?.lng)

  // Get all technician names
  const technicianIds = [...new Set(visits.map((v: any) => v.technician_id).filter(Boolean))]
  let technicians: { id: string, name: string | null }[] = []
  if (technicianIds.length > 0) {
    const { data: techs } = await admin
      .from('users')
      .select('id, name')
      .in('id', technicianIds)
    technicians = techs ?? []
  }

  const technicianMap = Object.fromEntries(technicians.map(t => [t.id, t.name]))

  const visitsWithTech = visits.map((v: any) => ({
    ...v,
    technician_name: technicianMap[v.technician_id] ?? 'Unassigned'
  }))

  // Week strip

  const weekDays = weekOf(selectedDate)

  const { data: weekVisits } = await admin
    .from('visits')
    .select('scheduled_date')
    .eq('org_id', locals.user!.org_id)
    .gte('scheduled_date', weekDays[0])
    .lte('scheduled_date', weekDays[6])

  const weekDates = weekDays.map(date => ({
    date,
    hasVisits: (weekVisits ?? []).some((v: any) => v.scheduled_date === date)
  }))

  return {
    visits: visitsWithTech,
    technicians,
    selectedDate,
    today,
    weekDates,
    googleMapsKey: PUBLIC_GOOGLE_MAPS_KEY
  }
}