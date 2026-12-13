<!-- Colour legend of technicians on a map (colours from `techColorMap`). -->
<script lang="ts">
	import { techColorMap } from '$lib/constants';
	import { formatWorkingDays } from '$lib/utils/availability';

	interface Props {
		technicians: { id: string; name: string | null; working_days?: number[] | null }[];
		/** Show each technician's working days. */
		showDays?: boolean;
		/** Add an "Unassigned" entry. */
		showUnassigned?: boolean;
	}

	let { technicians, showDays = false, showUnassigned = false }: Props = $props();

	const colors = $derived(techColorMap(technicians));
</script>

{#if technicians.length > 0}
	<div class="bg-card border border-border rounded-xl p-3 mb-4">
		<div class="flex flex-wrap gap-3">
			{#each technicians as tech (tech.id)}
				<div class="flex items-center gap-1.5">
					<span
						class="w-3 h-3 rounded-full flex-shrink-0"
						style="background-color: {colors[tech.id]}"
					></span>
					<span class="text-xs text-text">{tech.name}</span>
					{#if showDays && tech.working_days}
						<span class="text-xs text-muted">({formatWorkingDays(tech.working_days)})</span>
					{/if}
				</div>
			{/each}
			{#if showUnassigned}
				<div class="flex items-center gap-1.5">
					<span class="w-3 h-3 rounded-full flex-shrink-0 bg-slate-400"></span>
					<span class="text-xs text-muted">Unassigned</span>
				</div>
			{/if}
		</div>
	</div>
{/if}
