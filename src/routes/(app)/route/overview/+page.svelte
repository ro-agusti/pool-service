<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageData } from './$types';
	import { addDays } from '$lib/utils/dates';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import { formatDayLabel } from '$lib/utils/format';
	import WeekStrip from '$lib/components/WeekStrip.svelte';
	import { circleIcon, escapeHtml, latLng, loadGoogleMaps } from '$lib/google-maps';

	let { data }: { data: PageData } = $props();
	let { visits, technicians, selectedDate, today, weekDates } = $derived(data);

	let map: google.maps.Map | null = null;
	let mapEl: HTMLDivElement;

	// Assign a color to each technician
	const techColors = [
		'#0EA5E9', // sky-500
		'#8B5CF6', // violet-500
		'#F59E0B', // amber-500
		'#22C55E', // green-500
		'#EF4444', // red-500
		'#EC4899', // pink-500
		'#14B8A6', // teal-500
		'#F97316' // orange-500
	];

	let techColorMap = $derived(
		Object.fromEntries(technicians.map((t, i) => [t.id, techColors[i % techColors.length]]))
	);

	function changeWeek(offset: number) {
		const newDate = addDays(selectedDate, offset * 7);
		window.location.href = `/route/overview?date=${newDate}`;
	}

	onMount(() => {
		loadGoogleMaps().then(initMap);
	});

	function initMap() {
		if (!mapEl) return;

		map = new google.maps.Map(mapEl, {
			zoom: 11,
			center: { lat: -26.65, lng: 153.09 },
			mapTypeControl: false,
			streetViewControl: false,
			fullscreenControl: false,
			styles: [
				{ featureType: 'poi', stylers: [{ visibility: 'off' }] },
				{ featureType: 'transit', stylers: [{ visibility: 'off' }] }
			]
		});

		const bounds = new google.maps.LatLngBounds();

		visits.forEach((v) => {
			const pos = latLng(v.properties);
			if (!pos) return;
			const color = techColorMap[v.technician_id] ?? '#94A3B8';

			const marker = new google.maps.Marker({
				position: pos,
				map,
				icon: circleIcon(color, 16),
				title: v.properties.customers?.name
			});

			const iw = new google.maps.InfoWindow({
				content: `<div style="font-family:sans-serif;padding:4px;min-width:160px">
          <p style="font-weight:600;margin:0 0 2px;font-size:13px">${escapeHtml(v.properties.customers?.name)}</p>
          <p style="color:#64748b;font-size:11px;margin:0 0 2px">${escapeHtml(v.properties.address)}</p>
          <p style="color:${color};font-size:11px;margin:0;font-weight:600">👤 ${escapeHtml(v.technician_name)}</p>
        </div>`
			});

			marker.addListener('click', () => iw.open(map, marker));
			bounds.extend(pos);
		});

		if (visits.length > 0) map.fitBounds(bounds);
	}
</script>

<div>
	<!-- Header -->
	<div class="mb-4">
		<a
			href="/route?date={selectedDate}"
			class="text-sm text-muted hover:text-text transition-colors">← My route</a
		>
		<div class="flex items-center justify-between mt-2">
			<div>
				<h1 class="text-xl font-semibold text-text">Team overview</h1>
				<p class="text-sm text-muted">
					{formatDayLabel(selectedDate, today)} · {visits.length} visit{visits.length !== 1
						? 's'
						: ''} across {technicians.length}
					technician{technicians.length !== 1 ? 's' : ''}
				</p>
			</div>
		</div>
	</div>

	<WeekStrip
		{weekDates}
		{selectedDate}
		{today}
		hrefFor={(date) => `/route/overview?date=${date}`}
		onchangeweek={changeWeek}
		class="mb-4"
	/>

	<!-- Legend -->
	{#if technicians.length > 0}
		<div class="bg-card border border-border rounded-xl p-3 mb-4">
			<div class="flex flex-wrap gap-3">
				{#each technicians as tech, i (tech.id)}
					<div class="flex items-center gap-1.5">
						<span
							class="w-3 h-3 rounded-full flex-shrink-0"
							style="background-color: {techColors[i % techColors.length]}"
						></span>
						<span class="text-xs text-text">{tech.name}</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Map -->
	<div bind:this={mapEl} class="w-full h-80 rounded-xl border border-border mb-4 bg-surface"></div>

	<!-- Visit list grouped by technician -->
	{#if visits.length === 0}
		<div class="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
			No visits scheduled for this day
		</div>
	{:else}
		{#each technicians as tech, ti (tech.id)}
			{@const techVisits = visits.filter((v) => v.technician_id === tech.id)}
			{#if techVisits.length > 0}
				<div class="mb-4">
					<div class="flex items-center gap-2 mb-2">
						<span
							class="w-3 h-3 rounded-full flex-shrink-0"
							style="background-color: {techColors[ti % techColors.length]}"
						></span>
						<p class="text-sm font-medium text-text">{tech.name}</p>
						<span class="text-xs text-muted"
							>{techVisits.length} visit{techVisits.length !== 1 ? 's' : ''}</span
						>
					</div>
					<div class="bg-card border border-border rounded-xl overflow-hidden">
						{#each techVisits as v, i (v.id)}
							<a
								href="/visits/{v.id}"
								class="flex items-center gap-3 px-4 py-3 hover:bg-surface transition-colors {i !== 0
									? 'border-t border-border'
									: ''}"
							>
								<div
									class="w-2 h-2 rounded-full flex-shrink-0"
									style="background-color: {techColors[ti % techColors.length]}"
								></div>
								<div class="flex-1 min-w-0">
									<p class="text-sm font-medium text-text truncate">
										{v.properties?.customers?.name ?? '—'}
									</p>
									<p class="text-xs text-muted truncate">
										{v.properties?.address}{#if v.properties?.suburb}, {v.properties.suburb}{/if}
									</p>
								</div>
								<StatusBadge status={v.status} />
							</a>
						{/each}
					</div>
				</div>
			{/if}
		{/each}
	{/if}
</div>
