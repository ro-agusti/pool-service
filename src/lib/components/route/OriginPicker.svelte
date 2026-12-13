<!--
	"Starting from": address autocomplete or device location. The choice is kept in
	sessionStorage (`route_origin`) so it survives navigating between days.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '$lib/components/Icon.svelte';
	import Spinner from '$lib/components/Spinner.svelte';
	import { loadGoogleMaps } from '$lib/google-maps';
	import type { RouteOrigin } from '$lib/types/route';

	const STORAGE_KEY = 'route_origin';
	const CURRENT_LOCATION = 'Current location';

	let { origin = $bindable() }: { origin: RouteOrigin | null } = $props();

	let inputEl: HTMLInputElement;
	let locating = $state(false);

	function setOrigin(next: RouteOrigin) {
		origin = next;
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
	}

	function useCurrentLocation() {
		if (!navigator.geolocation) return;
		locating = true;
		navigator.geolocation.getCurrentPosition(
			(pos) => {
				setOrigin({
					lat: pos.coords.latitude,
					lng: pos.coords.longitude,
					label: CURRENT_LOCATION
				});
				inputEl.value = CURRENT_LOCATION;
				locating = false;
			},
			() => {
				locating = false;
			}
		);
	}

	onMount(() => {
		const saved = sessionStorage.getItem(STORAGE_KEY);
		if (saved) {
			origin = JSON.parse(saved) as RouteOrigin;
			inputEl.value = origin.label;
		}

		loadGoogleMaps().then(() => {
			const autocomplete = new google.maps.places.Autocomplete(inputEl, {
				componentRestrictions: { country: 'au' },
				fields: ['geometry', 'formatted_address']
			});
			autocomplete.addListener('place_changed', () => {
				const place = autocomplete.getPlace();
				const location = place.geometry?.location;
				if (location) {
					setOrigin({
						lat: location.lat(),
						lng: location.lng(),
						label: place.formatted_address ?? ''
					});
				}
			});
		});
	});
</script>

<div class="bg-card border border-border rounded-xl p-4 mb-4">
	<p class="text-sm font-medium text-text mb-2">Starting from</p>
	<div class="flex gap-2">
		<input
			bind:this={inputEl}
			type="text"
			placeholder="Enter starting address..."
			class="flex-1 px-3 py-2 rounded-lg border border-border bg-white text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary"
		/>
		<button
			type="button"
			onclick={useCurrentLocation}
			disabled={locating}
			class="flex items-center gap-1.5 px-3 py-2 border border-border rounded-lg text-xs text-muted hover:bg-surface transition-colors disabled:opacity-50 flex-shrink-0"
		>
			{#if locating}
				<Spinner size={12} />
			{:else}
				<Icon name="crosshair" size={12} />
			{/if}
			My location
		</button>
	</div>
	{#if origin?.label}
		<p class="text-xs text-muted mt-1.5">
			📍 {origin.label === CURRENT_LOCATION ? 'Location detected' : origin.label}
		</p>
	{/if}
</div>
