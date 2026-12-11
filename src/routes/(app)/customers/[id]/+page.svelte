<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import type { PageData } from './$types';
	import { WEEKDAYS_SHORT } from '$lib/constants';

	let { data }: { data: PageData } = $props();
	let { customer, properties } = $derived(data);

	let isAdmin = $derived(page.data.user?.role === 'admin');

	let confirmDeleteCustomer = $state(false);
	let confirmDeletePropertyId = $state<string | null>(null);
</script>

<div>
	<!-- Header -->
	<div class="mb-6">
		<a href="/customers" class="text-sm text-muted hover:text-text transition-colors">← Customers</a
		>
		<div class="flex items-center justify-between mt-2">
			<div class="flex items-center gap-3">
				<div
					class="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0"
				>
					<span class="text-primary font-medium">{customer.name.charAt(0).toUpperCase()}</span>
				</div>
				<h1 class="text-2xl font-semibold text-text">{customer.name}</h1>
			</div>
			{#if isAdmin}
				<div class="flex items-center gap-2">
					<a
						href="/customers/{customer.id}/edit"
						class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
						title="Edit customer"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="16"
							height="16"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round"
							viewBox="0 0 24 24"
							><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path
								d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
							/></svg
						>
					</a>
					{#if confirmDeleteCustomer}
						<form
							method="POST"
							action="?/deleteCustomer"
							use:enhance
							class="flex items-center gap-1"
						>
							<span class="text-sm text-muted">Sure?</span>
							<button
								type="submit"
								class="px-3 py-1.5 bg-danger text-white text-sm rounded-lg hover:opacity-90"
								>Yes</button
							>
							<button
								type="button"
								onclick={() => (confirmDeleteCustomer = false)}
								class="px-3 py-1.5 border border-border text-sm rounded-lg hover:bg-surface"
								>No</button
							>
						</form>
					{:else}
						<button
							onclick={() => (confirmDeleteCustomer = true)}
							class="p-2 border border-border rounded-lg text-muted hover:text-danger hover:bg-red-50 transition-colors"
							title="Delete customer"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="16"
								height="16"
								fill="none"
								stroke="currentColor"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								viewBox="0 0 24 24"
								><polyline points="3 6 5 6 21 6" /><path
									d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"
								/><path d="M10 11v6" /><path d="M14 11v6" /><path
									d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
								/></svg
							>
						</button>
					{/if}
				</div>
			{/if}
		</div>
	</div>

	<!-- Details -->
	<div class="bg-card border border-border rounded-xl divide-y divide-border">
		{#each [{ label: 'Email', value: customer.email }, { label: 'Phone', value: customer.phone }, { label: 'Notes', value: customer.notes }] as row (row.label)}
			{#if row.value}
				<div class="px-4 py-3 flex gap-4">
					<span class="text-sm text-muted w-20 flex-shrink-0">{row.label}</span>
					<span class="text-sm text-text">{row.value}</span>
				</div>
			{/if}
		{/each}
	</div>

	<!-- Properties section -->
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
		<div class="bg-card border border-border rounded-xl overflow-hidden">
			{#each properties as property, i (property.id)}
				<div class="px-4 py-3 {i !== 0 ? 'border-t border-border' : ''}">
					<a
						href="/customers/{customer.id}/properties/{property.id}"
						class="text-sm font-medium text-text hover:text-primary transition-colors"
					>
						{property.address}
					</a>
					<p class="text-xs text-muted mt-0.5">
						{[property.suburb, property.state, property.postcode].filter(Boolean).join(' ')}
					</p>
					<div class="flex items-center justify-between mt-2">
						<div class="flex flex-col gap-1">
							<div class="flex items-center gap-2">
								{#if property.pool_type}
									<span
										class="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize"
										>{property.pool_type}</span
									>
								{/if}
								{#if property.pool_volume_litres}
									<span class="text-xs text-muted"
										>{property.pool_volume_litres.toLocaleString()}L</span
									>
								{/if}
							</div>
							{#if property.active_plan}
								<div class="flex items-center gap-2 flex-wrap">
									<span class="text-xs text-muted capitalize"
										>{property.active_plan.recurrence}</span
									>
									<span class="text-xs text-muted">·</span>
									<span class="text-xs text-muted"
										>{WEEKDAYS_SHORT[property.active_plan.preferred_day_of_week]}</span
									>
									{#if property.active_plan.technician_name}
										<span class="text-xs text-muted"
											>· 👤 {property.active_plan.technician_name}</span
										>
									{/if}
								</div>
							{/if}
						</div>
						{#if isAdmin}
							<div class="flex items-center gap-1">
								<a
									href="/customers/{customer.id}/properties/{property.id}/edit"
									class="p-2 text-muted hover:text-text border border-border rounded-lg hover:bg-surface transition-colors"
									title="Edit property"
								>
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="14"
										height="14"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										viewBox="0 0 24 24"
										><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path
											d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
										/></svg
									>
								</a>
								{#if confirmDeletePropertyId === property.id}
									<form
										method="POST"
										action="?/deleteProperty"
										use:enhance={() => {
											return async ({ update }) => {
												await update();
											};
										}}
										class="flex items-center gap-1"
									>
										<input type="hidden" name="propertyId" value={property.id} />
										<button
											type="submit"
											class="text-xs px-2 py-1.5 bg-danger text-white rounded-lg hover:opacity-90"
											>Yes</button
										>
										<button
											type="button"
											onclick={() => (confirmDeletePropertyId = null)}
											class="text-xs px-2 py-1.5 border border-border rounded-lg hover:bg-surface"
											>No</button
										>
									</form>
								{:else}
									<button
										onclick={() => (confirmDeletePropertyId = property.id)}
										class="p-2 text-muted hover:text-danger border border-border rounded-lg hover:bg-red-50 transition-colors"
										title="Delete property"
									>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											width="14"
											height="14"
											fill="none"
											stroke="currentColor"
											stroke-width="2"
											stroke-linecap="round"
											stroke-linejoin="round"
											viewBox="0 0 24 24"
											><polyline points="3 6 5 6 21 6" /><path
												d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"
											/><path d="M10 11v6" /><path d="M14 11v6" /><path
												d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
											/></svg
										>
									</button>
								{/if}
							</div>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}

	<!-- Invoices section -->
	{#if data.invoices && data.invoices.length > 0}
		<div class="mt-8">
			<h2 class="text-lg font-medium text-text mb-3">Invoices</h2>

			<!-- Pending -->
			{#if data.invoices.filter((i: any) => i.status === 'pending' || i.status === 'overdue').length > 0}
				<p class="text-xs font-medium text-muted uppercase tracking-wider mb-2">Pending</p>
				<div class="bg-card border border-border rounded-xl overflow-hidden mb-4">
					{#each data.invoices.filter((i: any) => i.status === 'pending' || i.status === 'overdue') as inv, idx (inv.id)}
						<a
							href="/visits/{inv.visits?.id ?? ''}/invoice?from=customer&customerId={customer.id}"
							class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors {idx !==
							0
								? 'border-t border-border'
								: ''}"
						>
							<div>
								<p class="text-sm font-medium text-text">
									{inv.visits?.properties?.address ?? '—'}
									{#if inv.invoice_number}
										<span class="text-muted font-normal">#{inv.invoice_number}</span>
									{/if}
								</p>
								<p class="text-xs text-muted">
									{inv.visits?.scheduled_date
										? new Date(inv.visits.scheduled_date + 'T00:00:00').toLocaleDateString(
												'en-AU',
												{ day: 'numeric', month: 'short', year: 'numeric' }
											)
										: ''}
								</p>
							</div>
							<span
								class="text-xs px-2 py-0.5 rounded-full border
                {inv.status === 'overdue'
									? 'bg-red-50 text-red-500 border-red-200'
									: 'bg-amber-50 text-amber-600 border-amber-200'}
                capitalize">{inv.status}</span
							>
						</a>
					{/each}
				</div>
			{/if}

			<!-- Paid -->
			{#if data.invoices.filter((i: any) => i.status === 'paid').length > 0}
				<p class="text-xs font-medium text-muted uppercase tracking-wider mb-2">Paid</p>
				<div class="bg-card border border-border rounded-xl overflow-hidden">
					{#each data.invoices.filter((i: any) => i.status === 'paid') as inv, idx (inv.id)}
						<a
							href="/visits/{inv.visits?.id ?? ''}/invoice?from=customer&customerId={customer.id}"
							class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors {idx !==
							0
								? 'border-t border-border'
								: ''}"
						>
							<div>
								<p class="text-sm font-medium text-text">
									{inv.visits?.properties?.address ?? '—'}
									{#if inv.invoice_number}
										<span class="text-muted font-normal">#{inv.invoice_number}</span>
									{/if}
								</p>
								<p class="text-xs text-muted">
									{inv.visits?.scheduled_date
										? new Date(inv.visits.scheduled_date + 'T00:00:00').toLocaleDateString(
												'en-AU',
												{ day: 'numeric', month: 'short', year: 'numeric' }
											)
										: ''}
								</p>
							</div>
							<span
								class="text-xs px-2 py-0.5 rounded-full border bg-green-50 text-green-600 border-green-200"
								>Paid</span
							>
						</a>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
