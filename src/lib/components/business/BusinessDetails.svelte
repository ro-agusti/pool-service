<!-- Read-only business details: logo, name, ABN, phone, email and address. -->
<script lang="ts">
	import { orgAddress, type InvoiceOrg } from '$lib/invoice';

	let { org }: { org: InvoiceOrg } = $props();

	const rows = $derived([
		{ label: 'Business name', value: org.business_name },
		{ label: 'ABN', value: org.abn },
		{ label: 'Phone', value: org.phone },
		{ label: 'Email', value: org.email },
		{ label: 'Address', value: orgAddress(org) }
	]);
</script>

<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
	{#if org.logo_url}
		<div class="px-4 py-4">
			<img src={org.logo_url} alt="Business logo" class="h-12 object-contain" />
		</div>
	{/if}
	{#each rows as row (row.label)}
		{#if row.value}
			<div class="px-4 py-3 flex gap-4">
				<span class="text-sm text-muted w-32 flex-shrink-0">{row.label}</span>
				<span class="text-sm text-text">{row.value}</span>
			</div>
		{/if}
	{/each}
</div>
