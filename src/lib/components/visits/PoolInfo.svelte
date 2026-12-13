<!-- Pool type, volume, equipment and property notes; rows without a value are hidden. -->
<script lang="ts">
	import DetailRows from '$lib/components/DetailRows.svelte';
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
		{ label: 'Pool type', value: property?.pool_type, capitalize: true },
		{
			label: 'Volume',
			value: property?.pool_volume_litres
				? `${property.pool_volume_litres.toLocaleString()}L`
				: null
		},
		{ label: 'Pump', value: equipment?.pump, capitalize: true },
		{ label: 'Filter', value: equipment?.filter, capitalize: true },
		{ label: 'Chlorinator', value: equipment?.chlorinator, capitalize: true },
		{ label: 'Notes', value: property?.notes, capitalize: true }
	]);
</script>

<DetailRows {rows} class="mb-4" />
