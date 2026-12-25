<script lang="ts">
	import { page } from '$app/state';
	import type { PageData } from './$types';
	import DetailRows from '$lib/components/DetailRows.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import NextVisitCard from '$lib/components/customers/NextVisitCard.svelte';
	import ServicePlans from '$lib/components/customers/ServicePlans.svelte';
	import VisitHistory from '$lib/components/customers/VisitHistory.svelte';

	let { data }: { data: PageData } = $props();
	let { property, customer, plans, nextVisit, visitHistory } = $derived(data);

	let isAdmin = $derived(page.data.user?.role === 'admin');
	let propertyHref = $derived(`/customers/${customer?.id}/properties/${property.id}`);
</script>

<div>
	<div class="mb-6">
		<a
			href="/customers/{customer?.id}"
			class="text-sm text-muted hover:text-text transition-colors"
		>
			← {customer?.name}
		</a>
		<div class="flex items-start justify-between gap-3 mt-2">
			<div class="min-w-0">
				<h1 class="text-xl font-semibold text-text">{property.address}</h1>
				<p class="text-sm text-muted mt-0.5">
					{[property.suburb, property.state, property.postcode].filter(Boolean).join(' ')}
				</p>
			</div>
			{#if isAdmin}
				<a
					href="{propertyHref}/edit"
					aria-label="Edit property"
					class="flex-shrink-0 p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
				>
					<Icon name="edit" />
				</a>
			{/if}
		</div>
	</div>

	<NextVisitCard visit={nextVisit} />

	<DetailRows
		class="mb-8"
		rows={[
			{ label: 'Pool type', value: property.pool_type, capitalize: true },
			{
				label: 'Volume',
				value: property.pool_volume_litres
					? `${property.pool_volume_litres.toLocaleString()}L`
					: null
			},
			{ label: 'Notes', value: property.notes, capitalize: true }
		]}
	/>

	<ServicePlans {plans} {propertyHref} {isAdmin} />

	<VisitHistory visits={visitHistory ?? []} propertyId={property.id} />
</div>
