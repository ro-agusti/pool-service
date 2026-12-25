import { createClient } from './client';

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
