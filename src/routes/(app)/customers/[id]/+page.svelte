<script lang="ts">
	import { page } from '$app/state';
	import type { ActionData, PageData } from './$types';
	import ConfirmDeleteButton from '$lib/components/ConfirmDeleteButton.svelte';
	import DetailRows from '$lib/components/DetailRows.svelte';
	import FormError from '$lib/components/FormError.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import CustomerInvoices from '$lib/components/customers/CustomerInvoices.svelte';
	import PropertyCard from '$lib/components/customers/PropertyCard.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let { customer, properties, invoices } = $derived(data);

	let isAdmin = $derived(page.data.user?.role === 'admin');
</script>

<div>
	<FormError message={form?.error} />

	<div class="mb-6">
		<a href="/customers" class="text-sm text-muted hover:text-text transition-colors">← Customers</a
		>
		<div class="flex items-center justify-between gap-3 mt-2">
			<div class="flex items-center gap-3 min-w-0">
				<div
					class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0"
				>
					<span class="text-primary font-medium">{customer.name.charAt(0).toUpperCase()}</span>
				</div>
				<h1 class="text-2xl font-semibold text-text break-words min-w-0">{customer.name}</h1>
			</div>
			{#if isAdmin}
				<div class="flex items-center gap-2 flex-shrink-0">
					<a
						href="/customers/{customer.id}/edit"
						class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
						title="Edit customer"
						aria-label="Edit customer"
					>
						<Icon name="edit" />
					</a>
					<ConfirmDeleteButton action="?/deleteCustomer" title="Delete customer" size="md" />
				</div>
			{/if}
		</div>
	</div>

	<DetailRows
		labelWidth="w-20"
		rows={[
			{ label: 'Email', value: customer.email },
			{ label: 'Phone', value: customer.phone },
			{ label: 'Notes', value: customer.notes }
		]}
	/>

	<div class="mt-8 flex items-center justify-between mb-3">
		<h2 class="text-lg font-medium text-text">Properties</h2>
		{#if isAdmin}
			<a
				href="/customers/{customer.id}/properties/new"
				class="px-3 py-1.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
			>
				+ Add property
			</a>
		{/if}
	</div>

	{#if properties.length === 0}
		<div class="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
			No properties yet
		</div>
	{:else}
		<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
			{#each properties as property (property.id)}
				<PropertyCard {property} customerId={customer.id} {isAdmin} />
			{/each}
		</div>
	{/if}

	<CustomerInvoices {invoices} customerId={customer.id} />
</div>
