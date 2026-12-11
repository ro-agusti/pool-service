import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '$lib/database';

declare global {
	interface Window {
		/** Called from the nearby-visits map InfoWindow button. */
		moveVisit?: (visitId: string) => void;
	}

	namespace App {
		interface Locals {
			supabase: SupabaseClient<Database>;
			user: {
				id: string;
				org_id: string;
				role: string;
				name: string | null;
				email: string | null;
			} | null;
		}
	}
}

export {};
