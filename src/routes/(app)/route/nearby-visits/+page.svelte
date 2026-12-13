<script lang="ts">
	import type { PageData } from './$types';
	import NearbyMap from '$lib/components/route/NearbyMap.svelte';
	import NearbyVisitCard from '$lib/components/route/NearbyVisitCard.svelte';

	let { data }: { data: PageData } = $props();
	let { selectedDate, today, todayVisits, nearbyVisits, centerLat, centerLng } = $derived(data);

	let selectedVisitId = $state<string | null>(null);

	/** "Add to today" from the map: submit that visit's card form. */
	function moveFromMap(visitId: string) {
		selectedVisitId = visitId;
		const form = document.getElementById(`move-form-${visitId}`);
		if (form instanceof HTMLFormElement) form.requestSubmit();
	}
</script>

<div>
	<div class="mb-4">
		<a
			href="/route?date={selectedDate}"
			class="text-sm text-muted hover:text-text transition-colors">← Route</a
		>
		<h1 class="text-xl font-semibold text-text mt-2">Nearby visits</h1>
		<p class="text-sm text-muted">Next 3 days within 20km of today's route</p>
	</div>

	<div class="flex items-center gap-4 mb-3 px-1">
		<div class="flex items-center gap-1.5 text-xs text-muted">
			<span class="w-3 h-3 rounded-full bg-slate-400 inline-block"></span> Today's visits
		</div>
		<div class="flex items-center gap-1.5 text-xs text-muted">
			<span class="w-3 h-3 rounded-full bg-primary inline-block"></span> Nearby visits
		</div>
	</div>

	<NearbyMap
		{todayVisits}
		{nearbyVisits}
		center={centerLat && centerLng ? { lat: centerLat, lng: centerLng } : undefined}
		onselect={(id) => (selectedVisitId = id)}
		onmove={moveFromMap}
	/>

	{#if nearbyVisits.length === 0}
		<div class="bg-card border border-border rounded-xl p-8 text-center">
			<p class="text-sm font-medium text-text mb-1">No nearby visits found</p>
			<p class="text-xs text-muted">No pending visits within 20km in the next 3 days.</p>
		</div>
	{:else}
		<div class="space-y-2">
			{#each nearbyVisits as visit, i (visit.id)}
				<NearbyVisitCard
					{visit}
					number={i + 1}
					{today}
					toDate={selectedDate}
					selected={selectedVisitId === visit.id}
				/>
			{/each}
		</div>
	{/if}

	{#if todayVisits.length > 0}
		<div class="mt-6">
			<h2 class="text-sm font-medium text-muted mb-2">
				Today's route ({todayVisits.length} visits)
			</h2>
			<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
				{#each todayVisits as v (v.id)}
					<div class="px-4 py-2.5 flex items-center gap-3">
						<span class="w-2 h-2 rounded-full bg-slate-400 flex-shrink-0"></span>
						<div class="flex-1 min-w-0">
							<p class="text-sm text-text truncate">{v.properties?.customers?.name ?? '—'}</p>
							<p class="text-xs text-muted truncate">
								{v.properties?.address}{#if v.properties?.suburb}, {v.properties.suburb}{/if}
							</p>
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
