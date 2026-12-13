<!-- Text input with Google Places address autocomplete (Australia); fills the full formatted address. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { loadGoogleMaps } from '$lib/google-maps';

	interface Props {
		value: string;
		name?: string;
		id?: string;
		placeholder?: string;
		class?: string;
	}

	let {
		value = $bindable(),
		name = 'address',
		id,
		placeholder = '123 Main St, Suburb',
		class:
			className = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary'
	}: Props = $props();

	let input: HTMLInputElement;

	onMount(() => {
		loadGoogleMaps().then(() => {
			const autocomplete = new google.maps.places.Autocomplete(input, {
				componentRestrictions: { country: 'au' },
				fields: ['formatted_address'],
				types: ['address']
			});
			autocomplete.addListener('place_changed', () => {
				const place = autocomplete.getPlace();
				if (place.formatted_address) value = place.formatted_address;
			});
		});
	});
</script>

<input bind:this={input} type="text" {name} {id} bind:value {placeholder} class={className} />
