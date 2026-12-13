<!-- A property in the customer page: address, pool, active plan, and admin edit/delete. -->
<script lang="ts">
	import ConfirmDeleteButton from '$lib/components/ConfirmDeleteButton.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { WEEKDAYS_SHORT } from '$lib/constants';

	interface Props {
		property: {
			id: string;
			address: string | null;
			suburb: string | null;
			state: string | null;
			postcode: string | null;
			pool_type: string | null;
			pool_volume_litres: number | null;
			active_plan: {
				recurrence: string;
				preferred_day_of_week: number;
				technician_name: string | null;
			} | null;
		};
		customerId: string;
		isAdmin: boolean;
	}

	let { property, customerId, isAdmin }: Props = $props();

	const href = $derived(`/customers/${customerId}/properties/${property.id}`);
</script>

<div class="px-4 py-3">
	<a {href} class="text-sm font-medium text-text hover:text-primary transition-colors">
		{property.address}
	</a>
	<p class="text-xs text-muted mt-0.5">
		{[property.suburb, property.state, property.postcode].filter(Boolean).join(' ')}
	</p>
	<div class="flex items-center justify-between mt-2">
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				{#if property.pool_type}
					<span class="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize"
						>{property.pool_type}</span
					>
				{/if}
				{#if property.pool_volume_litres}
					<span class="text-xs text-muted">{property.pool_volume_litres.toLocaleString()}L</span>
				{/if}
			</div>
			{#if property.active_plan}
				<p class="text-xs text-muted">
					<span class="capitalize">{property.active_plan.recurrence}</span>
					· {WEEKDAYS_SHORT[property.active_plan.preferred_day_of_week]}
					{#if property.active_plan.technician_name}
						· 👤 {property.active_plan.technician_name}
					{/if}
				</p>
			{/if}
		</div>
		{#if isAdmin}
			<div class="flex items-center gap-1">
				<a
					href="{href}/edit"
					class="p-2 text-muted hover:text-text border border-border rounded-lg hover:bg-surface transition-colors"
					title="Edit property"
					aria-label="Edit property"
				>
					<Icon name="edit" size={14} />
				</a>
				<ConfirmDeleteButton
					action="?/deleteProperty"
					fields={{ propertyId: property.id }}
					title="Delete property"
				/>
			</div>
		{/if}
	</div>
</div>
