<script lang="ts">
	import type { PageData } from './$types';
	import { page } from '$app/state';
	import { addDays } from '$lib/utils/dates';
	import { formatDayLabel } from '$lib/utils/format';
	import type { RouteOrigin, RouteStop } from '$lib/types/route';
	import Icon from '$lib/components/Icon.svelte';
	import WeekStrip from '$lib/components/WeekStrip.svelte';
	import OriginPicker from '$lib/components/route/OriginPicker.svelte';
	import RouteMap from '$lib/components/route/RouteMap.svelte';
	import AiNextStep from '$lib/components/route/AiNextStep.svelte';
	import RouteStopCard from '$lib/components/route/RouteStopCard.svelte';

	let { data }: { data: PageData } = $props();
	let { visits, route, routeVisits, selectedDate, today, backlog, weekDates } = $derived(data);

	// Starts at the saved route origin; OriginPicker restores the session's choice on mount.
	// svelte-ignore state_referenced_locally
	let origin = $state<RouteOrigin | null>(
		route?.origin_lat != null && route?.origin_lng != null
			? { lat: route.origin_lat, lng: route.origin_lng, label: '' }
			: null
	);

	/** The optimized route if there is one, otherwise the day's visits by scheduled time. */
	let stops = $derived.by((): RouteStop[] => {
		if (routeVisits.length) {
			return routeVisits.flatMap((rv) =>
				rv.visits
					? [
							{
								visitId: rv.visits.id ?? rv.visit_id,
								status: rv.visits.status,
								customerName: rv.visits.properties?.customers?.name ?? null,
								address: rv.visits.properties?.address ?? null,
								suburb: rv.visits.properties?.suburb ?? null,
								lat: rv.visits.properties?.lat ?? null,
								lng: rv.visits.properties?.lng ?? null,
								arrival: rv.estimated_arrival,
								travelMins: rv.estimated_travel_mins,
								distanceMeters: rv.estimated_distance_meters
							}
						]
					: []
			);
		}
		return visits.map((v) => ({
			visitId: v.id,
			status: v.status,
			customerName: v.properties?.customers?.name ?? null,
			address: v.properties?.address ?? null,
			suburb: v.properties?.suburb ?? null,
			lat: v.properties?.lat ?? null,
			lng: v.properties?.lng ?? null,
			arrival: v.scheduled_time?.slice(0, 5) ?? null,
			travelMins: null,
			distanceMeters: null
		}));
	});

	function changeWeek(offset: number) {
		window.location.href = `/route?date=${addDays(selectedDate, offset * 7)}`;
	}

	const navLinkClass =
		'w-full mb-4 py-2.5 flex items-center justify-center gap-2 border border-border bg-card text-sm font-medium text-text rounded-xl hover:bg-surface transition-colors';
</script>

<div>
	<WeekStrip
		{weekDates}
		{selectedDate}
		{today}
		hrefFor={(date) => `/route?date=${date}`}
		onchangeweek={changeWeek}
		class="mb-4"
	/>

	<div class="mb-4">
		<h1 class="text-2xl font-semibold text-text">Route</h1>
		<p class="text-sm text-muted">
			{formatDayLabel(selectedDate, today)} · {visits.length} stop{visits.length !== 1 ? 's' : ''}
		</p>
	</div>

	<OriginPicker bind:origin />

	<RouteMap {origin} {stops} />

	{#if visits.length > 0}
		<AiNextStep {origin} {stops} backlog={backlog ?? []} {selectedDate} />

		<form method="POST" action="?/optimizeRoute" class="mb-4">
			<input type="hidden" name="date" value={selectedDate} />
			<input type="hidden" name="visitIds" value={JSON.stringify(visits.map((v) => v.id))} />
			<input type="hidden" name="originLat" value={origin?.lat ?? ''} />
			<input type="hidden" name="originLng" value={origin?.lng ?? ''} />
			<button
				type="submit"
				class="w-full py-2.5 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary-dark transition-colors"
			>
				✦ Optimize route
			</button>
		</form>
	{/if}

	{#if route?.optimized_at}
		<p class="text-xs text-muted mb-3">
			Optimized at {new Date(route.optimized_at).toLocaleTimeString('en-AU', {
				hour: '2-digit',
				minute: '2-digit'
			})}
		</p>
	{/if}

	{#if page.data.user?.role === 'admin'}
		<a href="/route/overview?date={selectedDate}" class={navLinkClass}>
			<Icon name="globe" size={14} />
			Team overview
		</a>
	{/if}

	<a href="/route/nearby-visits?date={selectedDate}" class={navLinkClass}>
		<Icon name="search" size={14} />
		Find nearby visits
	</a>

	{#if stops.length === 0}
		<div class="bg-card border border-border rounded-xl p-10 text-center text-muted text-sm">
			No visits scheduled for this day
		</div>
	{:else}
		<div class="space-y-2">
			{#each stops as stop, i (stop.visitId)}
				<RouteStopCard {stop} number={i + 1} />
			{/each}
		</div>
	{/if}
</div>
