<!-- Pool type, volume, equipment and property notes; rows without a value are hidden. -->
<script lang="ts">
	import type { PoolEquipment } from '$lib/database';

	interface Props {
		property: {
			pool_type: string | null;
			pool_volume_litres: number | null;
			notes: string | null;
		} | null;
		equipment: PoolEquipment | null | undefined;
	}

	let { property, equipment }: Props = $props();

	const rows = $derived([
		{ label: 'Pool type', value: property?.pool_type },
		{
			label: 'Volume',
			value: property?.pool_volume_litres
				? `${property.pool_volume_litres.toLocaleString()}L`
				: null
		},
		{ label: 'Pump', value: equipment?.pump },
		{ label: 'Filter', value: equipment?.filter },
		{ label: 'Chlorinator', value: equipment?.chlorinator },
		{ label: 'Notes', value: property?.notes }
	]);
</script>

<div class="bg-card border border-border rounded-xl divide-y divide-border mb-4">
	{#each rows as row (row.label)}
		{#if row.value}
			<div class="px-4 py-3 flex gap-4">
				<span class="text-sm text-muted w-24 flex-shrink-0">{row.label}</span>
				<span class="text-sm text-text capitalize">{row.value}</span>
			</div>
		{/if}
	{/each}
</div>
