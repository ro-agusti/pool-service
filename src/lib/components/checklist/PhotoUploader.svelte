<!--
	Visit photos: uploads to the `visit-photos` bucket under `<visitId>/` and submits `photos`
	(JSON array of public URLs).
-->
<script lang="ts">
	import { createClient } from '@supabase/supabase-js';
	import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

	let { visitId, initialPhotos }: { visitId: string; initialPhotos: string[] } = $props();

	// Initial value only; the uploader owns the list afterwards.
	// svelte-ignore state_referenced_locally
	let photos = $state<string[]>(initialPhotos);
	let uploading = $state(false);

	async function handleUpload(e: Event) {
		const input = e.target as HTMLInputElement;
		if (!input.files?.length) return;
		uploading = true;
		const supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);
		for (const file of Array.from(input.files)) {
			const safeName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
			const path = `${visitId}/${Date.now()}-${safeName}`;
			const { data: uploaded, error } = await supabase.storage
				.from('visit-photos')
				.upload(path, file, { upsert: true });
			if (!error && uploaded) {
				const {
					data: { publicUrl }
				} = supabase.storage.from('visit-photos').getPublicUrl(uploaded.path);
				photos = [...photos, publicUrl];
			}
		}
		uploading = false;
		input.value = '';
	}

	function remove(i: number) {
		photos = photos.filter((_, idx) => idx !== i);
	}
</script>

<input type="hidden" name="photos" value={JSON.stringify(photos)} />

<div class="bg-card border border-border rounded-xl p-4">
	<p class="text-sm font-medium text-text mb-3">Photos</p>
	<div class="grid grid-cols-3 gap-2 mb-3">
		{#each photos as url, i (i)}
			<div class="relative aspect-square">
				<img src={url} alt="Pool at this visit" class="w-full h-full object-cover rounded-lg" />
				<button
					type="button"
					aria-label="Remove photo"
					onclick={() => remove(i)}
					class="absolute top-1 right-1 w-5 h-5 bg-black/50 text-white rounded-full flex items-center justify-center text-xs hover:bg-black/70"
					>×</button
				>
			</div>
		{/each}
		<label
			class="aspect-square border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-surface transition-colors {uploading
				? 'opacity-50'
				: ''}"
		>
			{#if uploading}
				<svg
					class="animate-spin text-muted"
					xmlns="http://www.w3.org/2000/svg"
					width="20"
					height="20"
					fill="none"
					viewBox="0 0 24 24"
					><circle
						class="opacity-25"
						cx="12"
						cy="12"
						r="10"
						stroke="currentColor"
						stroke-width="4"
					/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" /></svg
				>
			{:else}
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="20"
					height="20"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					viewBox="0 0 24 24"
					class="text-muted"
					><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg
				>
				<span class="text-xs text-muted mt-1">Add photo</span>
			{/if}
			<input
				type="file"
				accept="image/*"
				multiple
				class="hidden"
				onchange={handleUpload}
				disabled={uploading}
			/>
		</label>
	</div>
</div>
