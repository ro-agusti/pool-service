<!--
	A product with move up/down, edit and delete. Posts to `?/reorder` (with the ids of every
	product in display order) and `?/delete`.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import type { Product } from './types';

	interface Props {
		product: Product;
		isFirst: boolean;
		isLast: boolean;
		/** Comma-separated ids of all products in display order. */
		allIds: string;
		onedit: () => void;
	}

	let { product, isFirst, isLast, allIds, onedit }: Props = $props();

	const moves = $derived([
		{ direction: 'up', icon: 'chevron-up', disabled: isFirst, label: 'Move up' },
		{ direction: 'down', icon: 'chevron-down', disabled: isLast, label: 'Move down' }
	] as const);
</script>

<div class="px-4 py-3 flex items-center gap-2">
	<div class="flex flex-col gap-0.5 flex-shrink-0">
		{#each moves as move (move.direction)}
			<form method="POST" action="?/reorder" use:enhance>
				<input type="hidden" name="id" value={product.id} />
				<input type="hidden" name="direction" value={move.direction} />
				<input type="hidden" name="all_ids" value={allIds} />
				<button
					type="submit"
					aria-label={move.label}
					disabled={move.disabled}
					class="p-0.5 text-muted hover:text-text disabled:opacity-30 transition-colors"
				>
					<Icon name={move.icon} size={12} strokeWidth={2.5} />
				</button>
			</form>
		{/each}
	</div>
	<div class="flex-1 min-w-0">
		<p class="text-sm font-medium text-text">{product.name}</p>
		<p class="text-xs text-muted">${product.unit_price.toFixed(2)} / {product.unit}</p>
	</div>
	<div class="flex items-center gap-2 flex-shrink-0">
		<button
			aria-label="Edit {product.name}"
			onclick={onedit}
			class="p-1.5 text-muted hover:text-text border border-border rounded-lg hover:bg-surface transition-colors"
		>
			<Icon name="edit" size={14} />
		</button>
		<form method="POST" action="?/delete" use:enhance>
			<input type="hidden" name="id" value={product.id} />
			<button
				type="submit"
				aria-label="Delete {product.name}"
				class="p-1.5 text-muted hover:text-danger border border-border rounded-lg hover:bg-red-50 transition-colors"
			>
				<Icon name="x" size={14} />
			</button>
		</form>
	</div>
</div>
