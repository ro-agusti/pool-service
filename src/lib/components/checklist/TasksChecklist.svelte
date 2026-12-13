<!-- Service tasks with checkboxes and subtotal. Submits `tasks_completed` (JSON array of ids). -->
<script lang="ts">
	import { toggled } from '$lib/utils/sets';

	interface Props {
		services: { id: string; name: string; unit_price: number }[];
		/** Ids of the checked services. */
		checked: Set<string>;
	}

	let { services, checked = $bindable() }: Props = $props();

	const subtotal = $derived(
		services.filter((s) => checked.has(s.id)).reduce((sum, s) => sum + s.unit_price, 0)
	);
</script>

<input type="hidden" name="tasks_completed" value={JSON.stringify([...checked])} />

{#if services.length > 0}
	<div class="bg-card border border-border rounded-xl p-4">
		<p class="text-sm font-medium text-text mb-3">Tasks</p>
		<div class="space-y-2">
			{#each services as svc (svc.id)}
				<label class="flex items-center justify-between gap-3 cursor-pointer py-1">
					<div class="flex items-center gap-3">
						<input
							type="checkbox"
							checked={checked.has(svc.id)}
							onchange={() => (checked = toggled(checked, svc.id))}
							class="w-5 h-5 rounded border-border text-primary focus:ring-primary"
						/>
						<span class="text-sm text-text">{svc.name}</span>
					</div>
					<span class="text-sm text-muted">${svc.unit_price.toFixed(2)}</span>
				</label>
			{/each}
		</div>
		{#if subtotal > 0}
			<div class="mt-3 pt-3 border-t border-border flex justify-between">
				<span class="text-xs text-muted">Services subtotal</span>
				<span class="text-xs font-medium text-text">${subtotal.toFixed(2)}</span>
			</div>
		{/if}
	</div>
{/if}
