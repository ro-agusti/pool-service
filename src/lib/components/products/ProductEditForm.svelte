<!-- Inline edit of a product's name, unit and price. Posts to `?/update`; closes after saving. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { PRODUCT_UNITS, type Product } from './types';

	let { product, onclose }: { product: Product; onclose: () => void } = $props();

	const inputClass =
		'px-3 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary';
</script>

<div class="px-4 py-3">
	<form
		method="POST"
		action="?/update"
		use:enhance={() => {
			return async ({ update }) => {
				await update();
				onclose();
			};
		}}
	>
		<input type="hidden" name="id" value={product.id} />
		<input type="hidden" name="is_chemical" value={product.is_chemical ? 'true' : 'false'} />
		<div class="space-y-2">
			<input
				type="text"
				name="name"
				aria-label="Name"
				value={product.name}
				class="w-full {inputClass}"
			/>
			<div class="grid grid-cols-2 gap-2">
				<select name="unit" aria-label="Unit" value={product.unit} class={inputClass}>
					{#each PRODUCT_UNITS as u (u)}<option value={u}>{u}</option>{/each}
				</select>
				<input
					type="number"
					name="unit_price"
					aria-label="Price per unit"
					value={product.unit_price}
					step="0.01"
					class={inputClass}
				/>
			</div>
		</div>
		<div class="flex gap-2 mt-2">
			<button
				type="submit"
				class="flex-1 py-1.5 bg-primary text-white text-xs font-medium rounded-lg">Save</button
			>
			<button
				type="button"
				onclick={onclose}
				class="py-1.5 px-3 border border-border text-xs rounded-lg">Cancel</button
			>
		</div>
	</form>
</div>
