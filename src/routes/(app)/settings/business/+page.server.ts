import type { PageServerLoad, Actions } from './$types'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'

export const load: PageServerLoad = async ({ locals }) => {
  const { data: orgSettings } = await admin
    .from('org_settings')
    .select('*')
    .eq('org_id', locals.user!.org_id)
    .maybeSingle()
  return { orgSettings: orgSettings ?? null }
}

export const actions: Actions = {
  save: async ({ request, locals }) => {
  const form = await request.formData()
  
  await admin.from('org_settings').upsert({
    org_id:        locals.user!.org_id,
    business_name: form.get('business_name') as string || null,
    address:       form.get('address')       as string || null,
    suburb:        form.get('suburb')        as string || null,
    state:         form.get('state')         as string || null,
    postcode:      form.get('postcode')      as string || null,
    phone:         form.get('phone')         as string || null,
    email:         form.get('email')         as string || null,
    abn:           form.get('abn')           as string || null,
    logo_url:      form.get('logo_url')      as string || null,
  }, { onConflict: 'org_id' })

  // Retornar los datos actualizados para que el enhance los reciba
  const { data: orgSettings } = await admin
    .from('org_settings')
    .select('*')
    .eq('org_id', locals.user!.org_id)
    .maybeSingle()

  return { orgSettings }
}
}