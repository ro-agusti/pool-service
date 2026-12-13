<!-- Tasks, chemicals, notes and photos of a completed visit's checklist (visit detail). -->
<script lang="ts">
	import type { ChemicalAdded } from '$lib/database';

	interface Props {
		checklist: {
			tasks_completed: string[] | null;
			chemicals_added: ChemicalAdded[] | null;
			notes: string | null;
			photos: string[] | null;
		};
		/** Product id → name, for the task list. */
		productMap: Record<string, string> | null | undefined;
	}

	let { checklist, productMap }: Props = $props();
</script>

{#snippet heading(text: string)}
	<p class="text-xs font-medium text-muted uppercase tracking-wider mb-2">{text}</p>
{/snippet}

{#if checklist.tasks_completed?.length}
	{@render heading('Tasks completed')}
	<div class="bg-card border border-border rounded-xl divide-y divide-border mb-4">
		{#each checklist.tasks_completed as taskId (taskId)}
			<div class="px-4 py-3 flex items-center gap-3">
				<span class="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0"></span>
				<span class="text-sm text-text">{productMap?.[taskId] ?? taskId}</span>
			</div>
		{/each}
	</div>
{/if}

{#if checklist.chemicals_added?.length}
	{@render heading('Chemicals added')}
	<div class="bg-card border border-border rounded-xl divide-y divide-border mb-4">
		{#each checklist.chemicals_added as chem, idx (idx)}
			<div class="px-4 py-3 flex items-center justify-between">
				<span class="text-sm text-text">{chem.name}</span>
				<span class="text-sm text-muted">{chem.amount} {chem.unit}</span>
			</div>
		{/each}
	</div>
{/if}

{#if checklist.notes}
	{@render heading('Notes')}
	<div class="bg-card border border-border rounded-xl px-4 py-3 mb-4">
		<p class="text-sm text-text">{checklist.notes}</p>
	</div>
{/if}

{#if checklist.photos?.length}
	{@render heading('Photos')}
	<div class="grid grid-cols-3 gap-2 mb-4">
		{#each checklist.photos as url, idx (idx)}
			<a href={url} target="_blank" class="aspect-square">
				<img src={url} alt="Pool at this visit" class="w-full h-full object-cover rounded-xl" />
			</a>
		{/each}
	</div>
{/if}
