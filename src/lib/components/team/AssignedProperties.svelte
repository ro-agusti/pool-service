<!-- Properties whose active service plan is assigned to the technician. -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { WEEKDAYS_SHORT } from '$lib/constants';

	interface Props {
		plans: {
			id: string;
			recurrence: string;
			preferred_day_of_week: number;
			properties: {
				id: string;
				address: string | null;
				suburb: string | null;
				customers: { id: string; name: string | null } | null;
			} | null;
		}[];
	}

	let { plans }: Props = $props();
</script>

{#if plans.length > 0}
	<div class="mb-6">
		<h2 class="text-base font-medium text-text mb-3">Assigned properties ({plans.length})</h2>
		<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
			{#each plans as plan (plan.id)}
				<a
					href="/customers/{plan.properties?.customers?.id}/properties/{plan.properties?.id}"
					class="flex items-center gap-3 px-4 py-3 hover:bg-surface transition-colors"
				>
					<div class="flex-1 min-w-0">
						<p class="text-sm font-medium text-text truncate">
							{plan.properties?.customers?.name ?? '—'}
						</p>
						<p class="text-xs text-muted truncate">
							{plan.properties?.address}{#if plan.properties?.suburb}, {plan.properties.suburb}{/if}
						</p>
					</div>
					<span class="text-xs text-muted capitalize flex-shrink-0">
						{plan.recurrence} · {WEEKDAYS_SHORT[plan.preferred_day_of_week]}
					</span>
					<Icon name="chevron-right" size={14} class="text-muted flex-shrink-0" />
				</a>
			{/each}
		</div>
	</div>
{/if}
