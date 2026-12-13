<!--
	Collapsible "Chemicals added": catalog chemicals (amount only) plus custom lines (name, amount,
	unit, price). Submits `chemicals_added` (JSON, lines with a positive amount).
-->
<script lang="ts">
	import { CHEMICAL_UNITS, chemLinesTotal, toChemicalsAdded, type ChemLine } from '$lib/water';

	let { lines = $bindable() }: { lines: ChemLine[] } = $props();

	let open = $state(true);
	const total = $derived(chemLinesTotal(lines));

	function addCustom() {
		lines = [...lines, { product_id: '', name: '', unit: 'L', unit_price: 0, amount: '' }];
	}
	function remove(i: number) {
		lines = lines.filter((_, idx) => idx !== i);
	}
	function lineTotal(line: ChemLine): number {
		return parseFloat(line.amount) * parseFloat(String(line.unit_price));
	}
</script>

<input type="hidden" name="chemicals_added" value={JSON.stringify(toChemicalsAdded(lines))} />

<div class="bg-card border border-border rounded-xl overflow-hidden">
	<button
		type="button"
		onclick={() => (open = !open)}
		class="w-full flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors"
	>
		<div class="flex items-center gap-2">
			<p class="text-sm font-medium text-text">Chemicals added</p>
			{#if total > 0}
				<span class="text-xs px-1.5 py-0.5 rounded-full bg-primary/10 text-primary"
					>${total.toFixed(2)}</span
				>
			{/if}
		</div>
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="16"
			height="16"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			viewBox="0 0 24 24"
			class="transition-transform {open ? 'rotate-180' : ''}"
			><polyline points="6 9 12 15 18 9" /></svg
		>
	</button>
	{#if open}
		<div class="px-4 pb-4 border-t border-border pt-3 space-y-2">
			{#each lines as line, i (i)}
				{#if line.product_id}
					<div class="flex items-center gap-2">
						<div class="flex-1 min-w-0">
							<p class="text-sm text-text truncate">{line.name}</p>
							<p class="text-xs text-muted">${line.unit_price.toFixed(2)} / {line.unit}</p>
						</div>
						<div class="flex items-center gap-1.5 flex-shrink-0">
							<input
								type="number"
								placeholder="0"
								step="0.1"
								min="0"
								bind:value={line.amount}
								class="w-20 px-2 py-1.5 text-sm border border-border rounded-lg text-right focus:outline-none focus:ring-2 focus:ring-primary"
							/>
							<span class="text-xs text-muted w-6">{line.unit}</span>
						</div>
						{#if lineTotal(line) > 0}
							<span class="text-xs font-medium text-text w-16 text-right flex-shrink-0">
								${lineTotal(line).toFixed(2)}
							</span>
						{:else}
							<span class="w-16 flex-shrink-0"></span>
						{/if}
					</div>
				{:else}
					<div class="flex-1 min-w-0">
						<div class="flex items-center gap-2">
							<input
								type="text"
								placeholder="Product name"
								bind:value={line.name}
								class="flex-1 min-w-0 px-2 py-1.5 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
							/>
							<input
								type="number"
								placeholder="0"
								step="0.1"
								min="0"
								bind:value={line.amount}
								class="w-16 px-2 py-1.5 text-sm border border-border rounded-lg text-right focus:outline-none focus:ring-2 focus:ring-primary"
							/>
							<select
								bind:value={line.unit}
								class="px-1 py-1.5 text-xs border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
							>
								{#each CHEMICAL_UNITS as u (u)}<option value={u}>{u}</option>{/each}
							</select>
							{#if lineTotal(line) > 0}
								<span class="text-xs font-medium text-text flex-shrink-0">
									${lineTotal(line).toFixed(2)}
								</span>
							{/if}
							<button
								type="button"
								aria-label="Remove chemical"
								onclick={() => remove(i)}
								class="p-1 text-muted hover:text-danger transition-colors flex-shrink-0"
							>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="14"
									height="14"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									viewBox="0 0 24 24"
									><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg
								>
							</button>
						</div>
						<div class="flex items-center gap-1 mt-1 pl-0.5">
							<span class="text-xs text-muted">$</span>
							<input
								type="number"
								placeholder="0.00"
								step="0.01"
								min="0"
								bind:value={line.unit_price}
								class="w-20 px-2 py-1 text-xs border border-border rounded-lg text-right focus:outline-none focus:ring-2 focus:ring-primary"
							/>
							<span class="text-xs text-muted">/ {line.unit}</span>
						</div>
					</div>
				{/if}
			{/each}
			<button
				type="button"
				onclick={addCustom}
				class="w-full py-2 border border-dashed border-border text-xs text-muted rounded-lg hover:bg-surface transition-colors mt-1"
			>
				+ Add other chemical
			</button>
		</div>
	{/if}
</div>
