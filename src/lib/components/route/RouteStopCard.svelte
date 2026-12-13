<!--
	A numbered stop of the day's route with ETA / drive time / distance and the next action
	(Start, Continue, View checklist) plus a Navigate button.
-->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import { visitStatusColor } from '$lib/constants';
	import { openDirections } from '$lib/google-maps';
	import type { RouteStop } from '$lib/types/route';
	import { formatTime } from '$lib/utils/format';

	let { stop, number }: { stop: RouteStop; number: number } = $props();

	const linkClass =
		'flex-1 py-1.5 text-xs font-medium rounded-lg border transition-colors text-center';
</script>

<div class="bg-card border border-border rounded-xl px-4 py-3">
	<div class="flex items-center gap-3 mb-2">
		<div
			class="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
			style="background-color: {visitStatusColor(stop.status)}"
		>
			{number}
		</div>
		<div class="flex-1 min-w-0">
			<p class="text-sm font-medium text-text truncate">{stop.customerName ?? '—'}</p>
			<p class="text-xs text-muted truncate">
				{stop.address}{#if stop.suburb}, {stop.suburb}{/if}
			</p>
			<div class="flex flex-wrap items-center gap-x-2 mt-0.5">
				{#if stop.arrival}
					<span class="text-xs text-primary font-medium">{formatTime(stop.arrival)}</span>
				{/if}
				{#if stop.travelMins}
					<span class="text-xs text-muted">· {stop.travelMins} min drive</span>
				{/if}
				{#if stop.distanceMeters}
					<span class="text-xs text-muted">· {(stop.distanceMeters / 1000).toFixed(1)} km</span>
				{/if}
			</div>
		</div>
		<StatusBadge status={stop.status} />
	</div>

	<div class="flex gap-2 pt-2 border-t border-border">
		{#if stop.status === 'pending' || stop.status === 'skipped'}
			<form method="POST" action="/visits?/startVisit" class="flex-1">
				<input type="hidden" name="visitId" value={stop.visitId} />
				<input type="hidden" name="fromRoute" value="true" />
				<button
					type="submit"
					class="w-full py-1.5 bg-primary text-white text-xs font-medium rounded-lg hover:bg-primary-dark transition-colors"
				>
					Start visit
				</button>
			</form>
		{:else if stop.status === 'in_progress'}
			<a
				href="/visits/{stop.visitId}?from=route"
				class="{linkClass} bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
			>
				Continue visit →
			</a>
		{:else if stop.status === 'completed'}
			<a
				href="/visits/{stop.visitId}?from=route"
				class="{linkClass} bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
			>
				View checklist
			</a>
		{/if}
		{#if stop.lat && stop.lng}
			<button
				type="button"
				onclick={() => openDirections(stop)}
				class="p-1.5 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors flex-shrink-0"
				title="Navigate"
				aria-label="Navigate"
			>
				<Icon name="navigation" size={14} />
			</button>
		{/if}
	</div>
</div>
