<!--
	Street, suburb, state and postcode inputs (`address`, `suburb`, `state`, `postcode`). Picking a
	Google Places suggestion in the street input fills the other fields.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { AU_STATES } from '$lib/constants';
	import { loadGoogleMaps, parseAuAddress } from '$lib/google-maps';

	interface Props {
		values: {
			address?: string | null;
			suburb?: string | null;
			state?: string | null;
			postcode?: string | null;
		};
		streetLabel?: string;
		required?: boolean;
		/** Suburb, state and postcode on one row. */
		compact?: boolean;
		placeholders?: { suburb?: string; postcode?: string };
		/** Prefix for input ids, to keep them unique on the page. */
		idPrefix?: string;
		labelClass?: string;
		inputClass?: string;
	}

	let {
		values,
		streetLabel = 'Street address',
		required = false,
		compact = false,
		placeholders = {},
		idPrefix = '',
		labelClass = 'form-label',
		inputClass = 'form-input'
	}: Props = $props();

	let addressInput: HTMLInputElement;
	let suburbInput: HTMLInputElement;
	let stateSelect: HTMLSelectElement;
	let postcodeInput: HTMLInputElement;

	onMount(() => {
		loadGoogleMaps().then(() => {
			const autocomplete = new google.maps.places.Autocomplete(addressInput, {
				componentRestrictions: { country: 'au' },
				fields: ['address_components'],
				types: ['address']
			});
			autocomplete.addListener('place_changed', () => {
				const components = autocomplete.getPlace().address_components;
				if (!components) return;
				const a = parseAuAddress(components);
				if (a.suburb) suburbInput.value = a.suburb;
				if (a.state) stateSelect.value = a.state;
				if (a.postcode) postcodeInput.value = a.postcode;
				if (a.street) addressInput.value = a.street;
			});
		});
	});
</script>

{#snippet suburbField()}
	<div>
		<label for="{idPrefix}suburb" class={labelClass}>Suburb</label>
		<input
			id="{idPrefix}suburb"
			name="suburb"
			type="text"
			bind:this={suburbInput}
			value={values.suburb ?? ''}
			class={inputClass}
			placeholder={placeholders.suburb ?? 'Bondi'}
		/>
	</div>
{/snippet}

{#snippet stateField()}
	<div>
		<label for="{idPrefix}state" class={labelClass}>State</label>
		<select id="{idPrefix}state" name="state" bind:this={stateSelect} class={inputClass}>
			{#each AU_STATES as s (s)}
				<option value={s} selected={values.state === s}>{s}</option>
			{/each}
		</select>
	</div>
{/snippet}

{#snippet postcodeField()}
	<div>
		<label for="{idPrefix}postcode" class={labelClass}>Postcode</label>
		<input
			id="{idPrefix}postcode"
			name="postcode"
			type="text"
			maxlength="4"
			bind:this={postcodeInput}
			value={values.postcode ?? ''}
			class={inputClass}
			placeholder={placeholders.postcode ?? '2026'}
		/>
	</div>
{/snippet}

<div>
	<label for="{idPrefix}address" class={labelClass}>
		{streetLabel}
		{#if required}<span class="text-danger">*</span>{/if}
	</label>
	<input
		id="{idPrefix}address"
		name="address"
		type="text"
		{required}
		bind:this={addressInput}
		value={values.address ?? ''}
		class={inputClass}
		placeholder="Start typing an address..."
	/>
</div>

{#if compact}
	<div class="grid grid-cols-3 gap-3">
		{@render suburbField()}
		{@render stateField()}
		{@render postcodeField()}
	</div>
{:else}
	<div class="grid grid-cols-2 gap-3">
		{@render suburbField()}
		{@render stateField()}
	</div>
	{@render postcodeField()}
{/if}
