<!-- Compact 3-column grid of a checklist's water readings (green in range, amber out of range). -->
<script lang="ts">
	import { WATER_PARAMS, waterStatus, type WaterReadings } from '$lib/water';

	let { readings }: { readings: WaterReadings } = $props();
</script>

<p class="text-xs font-medium text-muted uppercase tracking-wider mb-2">Water analysis</p>
<div class="grid grid-cols-3 gap-2 mb-4">
	{#each WATER_PARAMS as param (param.key)}
		{@const val = readings[param.key]}
		{#if val != null}
			<div class="bg-surface rounded-xl p-3">
				<p class="text-xs text-muted mb-1">{param.shortLabel}</p>
				<p
					class="text-lg font-semibold leading-none {waterStatus(val, param) === 'ok'
						? 'text-green-600'
						: 'text-amber-600'}"
				>
					{val}<span class="text-xs font-normal text-muted ml-0.5">{param.unit}</span>
				</p>
			</div>
		{/if}
	{/each}
</div>
