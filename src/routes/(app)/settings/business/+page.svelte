<script lang="ts">
	import type { ActionData, PageData } from './$types';
	import Icon from '$lib/components/Icon.svelte';
	import BusinessDetails from '$lib/components/business/BusinessDetails.svelte';
	import BusinessForm from '$lib/components/business/BusinessForm.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let { orgSettings } = $derived(data);

	// Start in the form the first time, when there are no settings yet.
	// svelte-ignore state_referenced_locally
	let editing = $state(!orgSettings);
</script>

<div>
	<div class="mb-6">
		<a href="/settings" class="text-sm text-muted hover:text-text transition-colors">← Settings</a>
		<div class="flex items-center justify-between mt-2">
			<h1 class="text-xl font-semibold text-text">Business details</h1>
			{#if orgSettings && !editing}
				<button
					onclick={() => (editing = true)}
					class="flex items-center gap-1.5 text-sm text-primary hover:underline"
				>
					<Icon name="edit" size={13} />
					Edit
				</button>
			{/if}
		</div>
	</div>

	{#if !editing && orgSettings}
		<BusinessDetails org={orgSettings} />
	{:else}
		<BusinessForm
			org={orgSettings}
			failure={form?.error ? { ...form, error: form.error } : null}
			oncancel={orgSettings ? () => (editing = false) : undefined}
			onsaved={() => (editing = false)}
		/>
	{/if}
</div>
