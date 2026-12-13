<!-- A titled list of products (services or chemicals) with inline editing. -->
<script lang="ts">
	import ProductEditForm from './ProductEditForm.svelte';
	import ProductRow from './ProductRow.svelte';
	import type { Product } from './types';

	interface Props {
		title: string;
		emptyText: string;
		products: Product[];
		/** Comma-separated ids of all products in display order. */
		allIds: string;
		/** Product being edited (shared across lists so only one is open). */
		editingId: string | null;
		class?: string;
	}

	let {
		title,
		emptyText,
		products,
		allIds,
		editingId = $bindable(),
		class: className = ''
	}: Props = $props();
</script>

<h2 class="text-sm font-medium text-muted uppercase tracking-wide mb-2">{title}</h2>
{#if products.length === 0}
	<div
		class="bg-card border border-border rounded-xl p-6 text-center text-sm text-muted {className}"
	>
		{emptyText}
	</div>
{:else}
	<div
		class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border {className}"
	>
		{#each products as product, i (product.id)}
			{#if editingId === product.id}
				<ProductEditForm {product} onclose={() => (editingId = null)} />
			{:else}
				<ProductRow
					{product}
					isFirst={i === 0}
					isLast={i === products.length - 1}
					{allIds}
					onedit={() => (editingId = product.id)}
				/>
			{/if}
		{/each}
	</div>
{/if}
