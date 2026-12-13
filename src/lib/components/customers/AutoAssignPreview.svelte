<!--
	Auto-assign preview: suggested technician changes with checkboxes, the resulting load per
	technician, and Apply. Posts the selected assignments to `?/applyAutoAssign`.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import { UNASSIGNED_COLOR } from '$lib/constants';
	import { isChange, type Assignment } from '$lib/utils/auto-assign';
	import { toggled } from '$lib/utils/sets';

	interface Props {
		assignments: Assignment[];
		/** Property ids whose suggestion will be applied. */
		selected: Set<string>;
		properties: {
			id: string;
			technician_id: string | null;
			active_plan: unknown;
			customers: { name: string | null } | null;
		}[];
		technicians: { id: string; name: string | null }[];
		colors: Record<string, string>;
		ondiscard: () => void;
		/** After the assignments were saved. */
		onapplied: () => void;
	}

	let {
		assignments,
		selected = $bindable(),
		properties,
		technicians,
		colors,
		ondiscard,
		onapplied
	}: Props = $props();

	let applying = $state(false);

	const changes = $derived(assignments.filter(isChange));

	/** Plans per technician if the selected suggestions are applied. */
	const loadAfter = $derived.by(() => {
		const byProperty = new Map(assignments.map((a) => [a.propertyId, a]));
		const counts: Record<string, number> = {};
		for (const p of properties) {
			if (!p.active_plan) continue;
			const a = byProperty.get(p.id);
			const techId = a && selected.has(p.id) ? a.technicianId : p.technician_id;
			if (techId) counts[techId] = (counts[techId] ?? 0) + 1;
		}
		return counts;
	});

	const techName = (id: string | null) => technicians.find((t) => t.id === id)?.name ?? '—';
	const customerName = (propertyId: string) =>
		properties.find((p) => p.id === propertyId)?.customers?.name ?? '—';
</script>

<div class="bg-slate-900 text-white rounded-xl p-4 mb-4">
	<div class="flex items-center justify-between mb-3">
		<div>
			<p class="text-sm font-semibold">Auto-assign preview</p>
			<p class="text-xs text-slate-400 mt-0.5">
				{changes.length} change{changes.length !== 1 ? 's' : ''} suggested · map shows preview colors
			</p>
		</div>
		<button
			aria-label="Discard preview"
			onclick={ondiscard}
			class="text-slate-400 hover:text-white transition-colors"
		>
			<Icon name="x" />
		</button>
	</div>

	{#if changes.length === 0}
		<p class="text-sm text-slate-400 mb-3">
			Current assignment is already optimal given distances and working days.
		</p>
	{:else}
		<div class="flex gap-3 mb-3 flex-wrap">
			{#each technicians as tech (tech.id)}
				<div class="flex items-center gap-1.5">
					<span class="w-2.5 h-2.5 rounded-full" style="background-color: {colors[tech.id]}"></span>
					<span class="text-xs text-slate-300"
						>{tech.name}: <strong class="text-white">{loadAfter[tech.id] ?? 0}</strong></span
					>
				</div>
			{/each}
		</div>

		<div class="space-y-2 mb-4 max-h-56 overflow-y-auto">
			{#each changes as a (a.propertyId)}
				<label class="flex items-start gap-3 cursor-pointer">
					<input
						type="checkbox"
						checked={selected.has(a.propertyId)}
						onchange={() => (selected = toggled(selected, a.propertyId))}
						class="mt-0.5 flex-shrink-0 accent-sky-400"
					/>
					<div class="flex-1 min-w-0">
						<div class="flex items-center gap-2 flex-wrap">
							<p class="text-sm text-white truncate">{customerName(a.propertyId)}</p>
							<div class="flex items-center gap-1 text-xs">
								<span
									class="w-2 h-2 rounded-full"
									style="background-color: {(a.currentTechId && colors[a.currentTechId]) ||
										UNASSIGNED_COLOR}"
								></span>
								<span class="text-slate-400">{techName(a.currentTechId)}</span>
								<span class="text-slate-500 mx-0.5">→</span>
								<span
									class="w-2 h-2 rounded-full"
									style="background-color: {colors[a.technicianId]}"
								></span>
								<span class="text-white font-medium">{techName(a.technicianId)}</span>
							</div>
						</div>
						<p class="text-xs text-slate-400 mt-0.5">{a.reason}</p>
					</div>
				</label>
			{/each}
		</div>

		<div class="flex items-center gap-3">
			<button
				onclick={() => (selected = new Set(changes.map((a) => a.propertyId)))}
				class="text-xs text-slate-400 hover:text-white transition-colors">Select all</button
			>
			<span class="text-slate-600">·</span>
			<button
				onclick={() => (selected = new Set())}
				class="text-xs text-slate-400 hover:text-white transition-colors">None</button
			>
			<div class="flex-1"></div>

			{#if selected.size > 0}
				<form
					method="POST"
					action="?/applyAutoAssign"
					use:enhance={() => {
						applying = true;
						return async ({ update }) => {
							await update();
							applying = false;
							onapplied();
						};
					}}
				>
					<input
						type="hidden"
						name="assignments"
						value={JSON.stringify(assignments.filter((a) => selected.has(a.propertyId)))}
					/>
					<button
						type="submit"
						disabled={applying}
						class="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
					>
						{applying
							? 'Applying…'
							: `Apply ${selected.size} change${selected.size !== 1 ? 's' : ''}`}
					</button>
				</form>
			{/if}
		</div>
	{/if}
</div>
