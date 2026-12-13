<script lang="ts">
	import { POOL_TYPES } from '$lib/constants';
	import { capitalize } from '$lib/utils/format';
	import AuAddressFields from './AuAddressFields.svelte';

	type PropertyValues = {
		address?: string | null;
		suburb?: string | null;
		state?: string | null;
		postcode?: string | null;
		pool_type?: string | null;
		pool_volume_litres?: number | string | null;
		notes?: string | null;
	};

	let { values = {}, hint }: { values?: PropertyValues; hint: string } = $props();
</script>

<AuAddressFields {values} required />

<div class="grid grid-cols-2 gap-3">
	<div>
		<label for="pool_type" class="form-label">Pool type</label>
		<select id="pool_type" name="pool_type" class="form-input">
			<option value="">— Select —</option>
			{#each POOL_TYPES as t (t)}
				<option value={t} selected={values.pool_type === t}>{capitalize(t)}</option>
			{/each}
		</select>
	</div>
	<div>
		<label for="pool_volume_litres" class="form-label">Volume (L)</label>
		<input
			id="pool_volume_litres"
			name="pool_volume_litres"
			type="number"
			min="0"
			value={values.pool_volume_litres ?? ''}
			class="form-input"
			placeholder="50000"
		/>
	</div>
</div>

<div>
	<label for="notes" class="form-label">Notes</label>
	<textarea
		id="notes"
		name="notes"
		rows="2"
		class="form-input resize-none"
		placeholder="Gate code, dog in yard, access notes...">{values.notes ?? ''}</textarea
	>
</div>

<p class="text-xs text-muted">📍 {hint}</p>
