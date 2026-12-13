<!-- "New product" form. Posts to `?/create`; closes after saving. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { PRODUCT_UNITS } from './types';

	let { onclose }: { onclose: () => void } = $props();

	let isChemical = $state(false);

	const inputClass =
		'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary';
</script>

<div class="bg-card border border-border rounded-xl p-4 mb-6">
	<h2 class="text-sm font-medium text-text mb-4">New product</h2>
	<form
		method="POST"
		action="?/create"
		use:enhance={() => {
			return async ({ update }) => {
				await update();
				onclose();
			};
		}}
	>
		<div class="space-y-3">
			<div>
				<label for="product-name" class="block text-xs text-muted mb-1">Name</label>
				<input
					id="product-name"
					type="text"
					name="name"
					placeholder="e.g. General clean, Salt"
					class={inputClass}
					required
				/>
			</div>
			<div class="grid grid-cols-2 gap-3">
				<div>
					<label for="product-unit" class="block text-xs text-muted mb-1">Unit</label>
					<select id="product-unit" name="unit" class={inputClass}>
						{#each PRODUCT_UNITS as u (u)}<option value={u}>{u}</option>{/each}
					</select>
				</div>
				<div>
					<label for="product-price" class="block text-xs text-muted mb-1">Price per unit ($)</label
					>
					<input
						id="product-price"
						type="number"
						name="unit_price"
						step="0.01"
						min="0"
						placeholder="0.00"
						class={inputClass}
						required
					/>
				</div>
			</div>
			<div class="flex items-center gap-2">
				<input type="checkbox" id="is_chemical_new" bind:checked={isChemical} class="rounded" />
				<input type="hidden" name="is_chemical" value={isChemical ? 'true' : 'false'} />
				<label for="is_chemical_new" class="text-sm text-text">This is a chemical</label>
			</div>
		</div>
		<div class="flex gap-2 mt-4">
			<button
				type="submit"
				class="flex-1 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
				>Save</button
			>
			<button
				type="button"
				onclick={onclose}
				class="py-2 px-4 border border-border text-sm rounded-lg hover:bg-surface transition-colors"
				>Cancel</button
			>
		</div>
	</form>
</div>
