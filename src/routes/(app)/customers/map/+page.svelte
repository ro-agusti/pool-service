<script lang="ts">
	import { onMount } from 'svelte';
	import type { PageData } from './$types';
	import { UNASSIGNED_COLOR, techColorMap } from '$lib/constants';
	import { circleIcon, latLng, loadGoogleMaps } from '$lib/google-maps';
	import { computeAssignments, isChange, type Assignment } from '$lib/utils/auto-assign';
	import Icon from '$lib/components/Icon.svelte';
	import Spinner from '$lib/components/Spinner.svelte';
	import TechLegend from '$lib/components/TechLegend.svelte';
	import AutoAssignPreview from '$lib/components/customers/AutoAssignPreview.svelte';
	import ReassignPanel from '$lib/components/customers/ReassignPanel.svelte';

	let { data }: { data: PageData } = $props();
	let { properties, technicians } = $derived(data);

	type MapProperty = PageData['properties'][number];

	let mapEl: HTMLDivElement;
	let map = $state.raw<google.maps.Map | null>(null);
	let markers: google.maps.Marker[] = [];

	let selectedProperty = $state<MapProperty | null>(null);

	// Auto-assign preview
	let computing = $state(false);
	let assignments = $state<Assignment[] | null>(null);
	let selectedAssignments = $state<Set<string>>(new Set());

	let colors = $derived(techColorMap(technicians));

	/** Technician colour, or the previewed one while the suggestion is selected. */
	function markerColor(p: MapProperty): string {
		const suggested = assignments?.find((a) => a.propertyId === p.id);
		const techId =
			suggested && selectedAssignments.has(p.id) ? suggested.technicianId : p.technician_id;
		return (techId && colors[techId]) || UNASSIGNED_COLOR;
	}

	onMount(() => {
		loadGoogleMaps().then(() => {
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
		});
	});

	// Redraw when the map loads, the data changes or the preview selection changes.
	$effect(() => {
		if (!map) return;
		markers.forEach((m) => m.setMap(null));
		markers = [];
		const bounds = new google.maps.LatLngBounds();
		for (const p of properties) {
			const pos = latLng(p);
			if (!pos) continue;
			const marker = new google.maps.Marker({
				position: pos,
				map,
				icon: circleIcon(markerColor(p)),
				title: p.customers?.name ?? undefined
			});
			marker.addListener('click', () => (selectedProperty = p));
			bounds.extend(pos);
			markers.push(marker);
		}
		if (properties.length > 0) map.fitBounds(bounds);
	});

	function computeAutoAssign() {
		computing = true;
		try {
			const result = computeAssignments(properties, technicians);
			assignments = result;
			selectedAssignments = new Set(result.filter(isChange).map((a) => a.propertyId));
		} finally {
			computing = false;
		}
	}

	function discardAssignments() {
		assignments = null;
		selectedAssignments = new Set();
	}
</script>

<div>
	<div class="mb-4">
		<a href="/customers" class="text-sm text-muted hover:text-text transition-colors">← Customers</a
		>
		<div class="flex items-center justify-between mt-2">
			<div>
				<h1 class="text-xl font-semibold text-text">Properties map</h1>
				<p class="text-sm text-muted">{properties.length} properties · tap a pin to reassign</p>
			</div>
			<button
				onclick={computeAutoAssign}
				disabled={computing || technicians.length < 2}
				class="flex items-center gap-1.5 px-3 py-2 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50"
			>
				{#if computing}
					<Spinner size={14} />
					Computing…
				{:else}
					<Icon name="navigation" size={14} />
					Auto-assign zones
				{/if}
			</button>
		</div>
	</div>

	<TechLegend {technicians} showDays showUnassigned />

	<div
		bind:this={mapEl}
		class="w-full h-[340px] rounded-xl border border-border mb-4 bg-surface"
	></div>

	{#if assignments}
		<AutoAssignPreview
			{assignments}
			bind:selected={selectedAssignments}
			{properties}
			{technicians}
			{colors}
			ondiscard={discardAssignments}
			onapplied={() => {
				discardAssignments();
				window.location.reload();
			}}
		/>
	{/if}

	{#if selectedProperty}
		{#key selectedProperty.id}
			<ReassignPanel
				property={selectedProperty}
				{technicians}
				{colors}
				onclose={() => (selectedProperty = null)}
				onreassigned={() => {
					selectedProperty = null;
					window.location.reload();
				}}
			/>
		{/key}
	{/if}
</div>
