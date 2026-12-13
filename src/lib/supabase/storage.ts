// Browser uploads to Supabase Storage, as the signed-in user (bucket policies apply to the
// `authenticated` role).

import { createClient } from './client';

/**
 * Uploads `file` to `bucket` under `<folder>/<timestamp>-<safe name>` and returns its public URL,
 * or null if the upload failed.
 */
export async function uploadPublicFile(
	bucket: string,
	folder: string,
	file: File
): Promise<string | null> {
	const supabase = createClient();
	const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
	const { data, error } = await supabase.storage
		.from(bucket)
		.upload(`${folder}/${Date.now()}-${safeName}`, file, { upsert: true });
	if (error || !data) {
		console.error(`Upload to ${bucket} failed`, error);
		return null;
	}
	return supabase.storage.from(bucket).getPublicUrl(data.path).data.publicUrl;
}
