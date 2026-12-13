<!-- Business logo preview with Upload / Change / Remove. Submits `logo_url`. -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { uploadPublicFile } from '$lib/supabase/storage';

	let { url = $bindable() }: { url: string } = $props();

	let uploading = $state(false);
	let failed = $state(false);

	async function handleUpload(e: Event) {
		const input = e.target as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		uploading = true;
		const uploaded = await uploadPublicFile('visit-photos', 'logos', file);
		failed = !uploaded;
		if (uploaded) url = uploaded;
		uploading = false;
		input.value = '';
	}
</script>

<input type="hidden" name="logo_url" value={url} />

<div>
	<p class="text-xs font-medium text-muted mb-2">Logo</p>
	<div class="flex items-center gap-3">
		{#if url}
			<img src={url} alt="Logo" class="h-12 object-contain rounded-lg border border-border" />
		{:else}
			<div
				class="w-12 h-12 rounded-lg border border-dashed border-border bg-surface flex items-center justify-center"
			>
				<Icon name="image" stroke="#94a3b8" />
			</div>
		{/if}
		<label class="cursor-pointer">
			<span
				class="text-xs text-primary border border-primary/30 rounded-lg px-3 py-1.5 hover:bg-primary/5 transition-colors"
			>
				{uploading ? 'Uploading…' : url ? 'Change logo' : 'Upload logo'}
			</span>
			<input
				type="file"
				accept="image/*"
				class="hidden"
				onchange={handleUpload}
				disabled={uploading}
			/>
		</label>
		{#if url}
			<button
				type="button"
				onclick={() => (url = '')}
				class="text-xs text-muted hover:text-danger transition-colors">Remove</button
			>
		{/if}
	</div>
	{#if failed}
		<p class="text-xs text-danger mt-2">The logo could not be uploaded. Try again.</p>
	{/if}
</div>
