import { error, redirect } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'

// Session is enforced in hooks.server.ts for every /api route.
export const POST: RequestHandler = async ({ request, locals }) => {
  const user = locals.user!
  const form = await request.formData()
  const visitId   = form.get('visitId') as string
  const oldStatus = form.get('oldStatus') as string
  const fromRoute = form.get('fromRoute') === 'true'


  const { data: updated } = await admin
    .from('visits')
    .update({ status: 'in_progress' })
    .eq('id', visitId)
    .eq('org_id', user.org_id)
    .select('id')
  if (!updated?.length) error(404, 'Visit not found')

  await admin.from('visit_logs').insert({
    visit_id: visitId,
    org_id: user.org_id,
    changed_by: user.id,
    old_status: oldStatus,
    new_status: 'in_progress'
  })

  throw redirect(303, `/visits/${visitId}${fromRoute ? '?from=route' : ''}`)
}
