<!--
	Map of the day's remaining stops (numbered, coloured by status) and the starting point.
	Completed and cancelled stops are left out.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { visitStatusColor } from '$lib/constants';
	import { circleIcon, escapeHtml, latLng, loadGoogleMaps } from '$lib/google-maps';
	import type { RouteOrigin, RouteStop } from '$lib/types/route';

	let { origin, stops }: { origin: RouteOrigin | null; stops: RouteStop[] } = $props();

	let mapEl: HTMLDivElement;
	let map = $state.raw<google.maps.Map | null>(null);
	let markers: google.maps.Marker[] = [];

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

	$effect(() => {
		if (map) drawMarkers(map, origin, stops);
	});

	function drawMarkers(map: google.maps.Map, origin: RouteOrigin | null, stops: RouteStop[]) {
		markers.forEach((m) => m.setMap(null));
		markers = [];
		const bounds = new google.maps.LatLngBounds();

		if (origin) {
			markers.push(
				new google.maps.Marker({
					position: { lat: origin.lat, lng: origin.lng },
					map,
					icon: circleIcon('#1e293b', 12),
					title: 'Starting point'
				})
			);
			bounds.extend({ lat: origin.lat, lng: origin.lng });
		}

		const remaining = stops.filter(
			(s) => latLng(s) && s.status !== 'completed' && s.status !== 'cancelled'
		);
		remaining.forEach((stop, i) => {
			const pos = latLng(stop)!;
			const marker = new google.maps.Marker({
				position: pos,
				map,
				label: { text: String(i + 1), color: 'white', fontSize: '12px', fontWeight: 'bold' },
				icon: circleIcon(visitStatusColor(stop.status), 18),
				title: stop.customerName ?? undefined
			});
			const infoWindow = new google.maps.InfoWindow({
				content: `<div style="font-family:sans-serif;padding:4px;min-width:150px">
          <p style="font-weight:600;margin:0 0 2px">${escapeHtml(stop.customerName)}</p>
          <p style="color:#64748b;font-size:12px;margin:0">${escapeHtml(stop.address)}</p>
        </div>`
			});
			marker.addListener('click', () => infoWindow.open(map, marker));
			markers.push(marker);
			bounds.extend(pos);
		});

		if (remaining.length > 0 || origin) map.fitBounds(bounds);
	}
</script>

<div bind:this={mapEl} class="w-full h-64 rounded-xl border border-border mb-4 bg-surface"></div>
