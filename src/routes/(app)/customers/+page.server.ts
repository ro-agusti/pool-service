// src/routes/(app)/customers/+page.server.ts
import { fail } from '@sveltejs/kit'
import type { PageServerLoad, Actions } from './$types'
import { supabaseAdmin as admin } from '$lib/server/supabase-admin'
import { getXeroToken } from '$lib/server/xero'

// ── Load ──────────────────────────────────────────────────────────────────────

/** The fields we read from Xero's GET /Contacts response. */
interface XeroContact {
  ContactID: string
  Name: string
  EmailAddress?: string
  Phones?: { PhoneType: string; PhoneNumber?: string }[]
}

export const load: PageServerLoad = async ({ locals, url }) => {
  const search = url.searchParams.get('search') ?? ''
  const isAdmin = locals.user?.role === 'admin'

  if (!isAdmin) {
    // Technicians only see customers they have visits for
    const { data: visits } = await locals.supabase
      .from('visits')
      .select('properties(customer_id)')
      .eq('technician_id', locals.user!.id)
    const customerIds = [...new Set(
      (visits ?? []).map((v) => v.properties?.customer_id).filter(Boolean)
    )]
    if (customerIds.length === 0) return { customers: [], search, newXeroContacts: [] }
    let query = locals.supabase
      .from('customers')
      .select('id, name, email, phone, created_at, xero_contact_id')
      .in('id', customerIds)
      .order('name')
    if (search) query = query.ilike('name', `%${search}%`)
    const { data } = await query
    return { customers: data ?? [], search, newXeroContacts: [] }
  }

  let customersQuery = locals.supabase
    .from('customers')
    .select('id, name, email, phone, created_at, xero_contact_id')
    .order('name')
  if (search) customersQuery = customersQuery.ilike('name', `%${search}%`)
  const { data: customersData } = await customersQuery
  const customers = customersData ?? []

  // ── Poll Xero for new contacts (admin only) ───────────────────────────────
  let newXeroContacts: Array<{ xeroId: string; name: string; email: string | null; phone: string | null }> = []

  try {
    const auth = await getXeroToken(locals.user!.org_id)

    if (auth) {
      // Fetch Xero contacts that are customers
      const res = await fetch(
        'https://api.xero.com/api.xro/2.0/Contacts?where=IsCustomer%3D%3Dtrue&summaryOnly=false',
        {
          headers: {
            Authorization: `Bearer ${auth.token}`,
            'Xero-tenant-id': auth.tenantId,
            Accept: 'application/json'
          }
        }
      )

      if (res.ok) {
        const data = await res.json()
        const xeroContacts: XeroContact[] = data.Contacts ?? []

        // Get all xero_contact_ids already linked in ClearWave
        const linkedIds = new Set(customers.map((c) => c.xero_contact_id).filter(Boolean))

        // Find contacts in Xero not yet in ClearWave
        newXeroContacts = xeroContacts
          .filter((c) => !linkedIds.has(c.ContactID))
          .map((c) => ({
            xeroId: c.ContactID,
            name: c.Name,
            email: c.EmailAddress || null,
            phone: c.Phones?.find((p) => p.PhoneType === 'MOBILE')?.PhoneNumber || null
          }))
          .slice(0, 50) // cap at 50 to avoid huge lists
      }
    }
  } catch (e) {
    // Xero polling failed silently — don't break the page
    console.error('Xero contact poll failed:', e)
  }

  return { customers, search, newXeroContacts }
}

// ── Actions ───────────────────────────────────────────────────────────────────

export const actions: Actions = {
  importXeroContacts: async ({ locals, request }) => {
    if (locals.user?.role !== 'admin') return fail(403, { error: 'Forbidden' })

    const form = await request.formData()
    const selected = form.getAll('contactIds') as string[]
    const namesRaw = form.get('contactNames') as string
    const emailsRaw = form.get('contactEmails') as string
    const phonesRaw = form.get('contactPhones') as string

    if (!selected.length) return fail(400, { error: 'No contacts selected' })

    const names = JSON.parse(namesRaw) as Record<string, string>
    const emails = JSON.parse(emailsRaw) as Record<string, string | null>
    const phones = JSON.parse(phonesRaw) as Record<string, string | null>


    const rows = selected.map(xeroId => ({
      org_id: locals.user!.org_id,
      name: names[xeroId] ?? 'Unknown',
      email: emails[xeroId] ?? null,
      phone: phones[xeroId] ?? null,
      xero_contact_id: xeroId
    }))

    const { error } = await admin.from('customers').insert(rows)
    if (error) return fail(500, { error: 'Could not import contacts' })

    return { imported: selected.length }
  }
}