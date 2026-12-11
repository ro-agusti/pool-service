import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import type { Database } from '$lib/database';

/**
 * Service-role client. Bypasses RLS — every query made with it MUST be scoped
 * to the current user's org_id (see $lib/server/guards).
 */
export const supabaseAdmin = createClient<Database>(
	PUBLIC_SUPABASE_URL,
	SUPABASE_SERVICE_ROLE_KEY,
	{
		auth: { persistSession: false, autoRefreshToken: false }
	}
);
