<!-- Compact visit link (month view list): customer, address, technician, time, status. -->
<script lang="ts">
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import { formatTime } from '$lib/utils/format';
	import type { DayVisit } from './VisitCard.svelte';

	let { visit }: { visit: DayVisit } = $props();
</script>

<a
	href="/visits/{visit.id}"
	class="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3"
>
	<div class="min-w-0 flex-1">
		<p class="text-sm font-medium text-text truncate">
			{visit.properties?.customers?.name ?? '—'}
		</p>
		<p class="text-xs text-muted truncate">
			{visit.properties?.address}{#if visit.properties?.suburb}, {visit.properties.suburb}{/if}
		</p>
		{#if visit.technician_name}
			<p class="text-xs text-muted mt-0.5">👤 {visit.technician_name}</p>
		{/if}
		{#if visit.scheduled_time}
			<p class="text-xs text-muted mt-0.5">{formatTime(visit.scheduled_time)}</p>
		{/if}
	</div>
	<StatusBadge status={visit.status} />
</a>
