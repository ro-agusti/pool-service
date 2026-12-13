<!--
	Map of today's visits (grey) and nearby pending visits (numbered, blue). A nearby visit's
	InfoWindow has an "Add to today" button that calls `onmove`.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { UNASSIGNED_COLOR, VISIT_STATUS_COLORS } from '$lib/constants';
	import { circleIcon, createMap, escapeHtml, latLng, loadGoogleMaps } from '$lib/google-maps';
	import { formatDate } from '$lib/utils/format';

	type MapVisit = {
		id: string;
		properties: {
			lat: number | null;
			lng: number | null;
			address: string | null;
			customers: { name: string | null } | null;
		};
	};

	interface Props {
		todayVisits: MapVisit[];
		nearbyVisits: (MapVisit & { scheduled_date: string; distanceKm: number | null })[];
		center: google.maps.LatLngLiteral | undefined;
		onselect: (visitId: string) => void;
		onmove: (visitId: string) => void;
	}

	let { todayVisits, nearbyVisits, center, onselect, onmove }: Props = $props();

	let mapEl: HTMLDivElement;
	const NEARBY = VISIT_STATUS_COLORS.pending;

	onMount(() => {
		// The InfoWindow HTML can't hold Svelte handlers, so its button calls this global.
		window.moveVisit = (visitId) => onmove(visitId);
		loadGoogleMaps().then(draw);
		return () => {
			delete window.moveVisit;
		};
	});

	function draw() {
		const map = createMap(mapEl, center);
		const bounds = new google.maps.LatLngBounds();

		for (const v of todayVisits) {
			const pos = latLng(v.properties);
			if (!pos) continue;
			const marker = new google.maps.Marker({
				position: pos,
				map,
				icon: { ...circleIcon(UNASSIGNED_COLOR), fillOpacity: 0.8 },
				title: v.properties.customers?.name ?? undefined
			});
			const iw = new google.maps.InfoWindow({
				content: `<div style="font-family:sans-serif;padding:4px">
          <p style="font-weight:600;margin:0 0 2px;font-size:13px">${escapeHtml(v.properties.customers?.name)}</p>
          <p style="color:#64748b;font-size:11px;margin:0">${escapeHtml(v.properties.address)}</p>
          <p style="color:#94a3b8;font-size:11px;margin:2px 0 0">Scheduled today</p>
        </div>`
			});
			marker.addListener('click', () => iw.open(map, marker));
			bounds.extend(pos);
		}

		nearbyVisits.forEach((v, i) => {
			const pos = latLng(v.properties);
			if (!pos) return;
			const marker = new google.maps.Marker({
				position: pos,
				map,
				label: { text: String(i + 1), color: 'white', fontSize: '12px', fontWeight: 'bold' },
				icon: circleIcon(NEARBY, 18),
				title: v.properties.customers?.name ?? undefined
			});
			const distance = v.distanceKm ? ` · ${v.distanceKm} km` : '';
			const iw = new google.maps.InfoWindow({
				content: `<div style="font-family:sans-serif;padding:4px;min-width:180px">
          <p style="font-weight:600;margin:0 0 2px;font-size:13px">${escapeHtml(v.properties.customers?.name)}</p>
          <p style="color:#64748b;font-size:11px;margin:0 0 4px">${escapeHtml(v.properties.address)}</p>
          <p style="color:${NEARBY};font-size:11px;margin:0 0 8px">${formatDate(v.scheduled_date, 'weekday')}${distance}</p>
          <button onclick="window.moveVisit('${escapeHtml(v.id)}')"
            style="width:100%;padding:6px;background:${NEARBY};color:white;border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer">
            ✦ Add to today
          </button>
        </div>`
			});
			marker.addListener('click', () => {
				iw.open(map, marker);
				onselect(v.id);
			});
			bounds.extend(pos);
		});

		if (todayVisits.length > 0 || nearbyVisits.length > 0) map.fitBounds(bounds);
	}
</script>

<div bind:this={mapEl} class="w-full h-72 rounded-xl border border-border mb-4 bg-surface"></div>
