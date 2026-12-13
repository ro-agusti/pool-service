// Browser uploads to Supabase Storage.
//
// Note: this uses a plain anon-key client (no user session), as the upload code always has.
// Bucket policies must allow it.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

/**
 * Uploads `file` to `bucket` under `<folder>/<timestamp>-<safe name>` and returns its public URL,
 * or null if the upload failed.
 */
export async function uploadPublicFile(
	bucket: string,
	folder: string,
	file: File
): Promise<string | null> {
	const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);
	const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
	const { data, error } = await supabase.storage
		.from(bucket)
		.upload(`${folder}/${Date.now()}-${safeName}`, file, { upsert: true });
	if (error || !data) return null;
	return supabase.storage.from(bucket).getPublicUrl(data.path).data.publicUrl;
}
