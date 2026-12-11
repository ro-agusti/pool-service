// src/routes/(app)/settings/integrations/+page.server.ts
import { fail, redirect } from '@sveltejs/kit'
import type { Actions, PageServerLoad } from './$types'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'

export const load: PageServerLoad = async ({ locals, url }) => {
  if (locals.user?.role !== 'admin') throw redirect(303, '/visits')


  const { data: integration } = await admin
    .from('integrations')
    .select('tenant_name, connected_at, token_expires_at')
    .eq('org_id', locals.user.org_id)
    .eq('provider', 'xero')
    .maybeSingle()

  return {
    integration,
    success: url.searchParams.get('success'),
    error: url.searchParams.get('error')
  }
}

export const actions: Actions = {
  disconnectXero: async ({ locals }) => {
    if (locals.user?.role !== 'admin') return fail(403, { error: 'Forbidden' })


    const { error } = await admin
      .from('integrations')
      .delete()
      .eq('org_id', locals.user!.org_id)
      .eq('provider', 'xero')

    if (error) return fail(500, { error: 'Could not disconnect Xero' })
    return { disconnected: true }
  }
}