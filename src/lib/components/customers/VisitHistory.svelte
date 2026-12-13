<!-- "Visit history" of a property with a status filter (select on mobile, buttons on desktop). -->
<script lang="ts">
	import CollapsibleSection from '$lib/components/CollapsibleSection.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import InvoiceStatusBadge from '$lib/components/InvoiceStatusBadge.svelte';
	import SegmentedControl from '$lib/components/SegmentedControl.svelte';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import { formatDate, formatTime } from '$lib/utils/format';

	interface Props {
		visits: {
			id: string;
			status: string;
			scheduled_date: string;
			scheduled_time: string | null;
			skip_reason: string | null;
			hasChecklist: boolean;
			invoiceStatus: string | null;
		}[];
		propertyId: string;
	}

	let { visits, propertyId }: Props = $props();

	type Filter = 'all' | 'completed' | 'in_progress' | 'skipped' | 'cancelled' | 'pending';
	const FILTERS: readonly { value: Filter; label: string }[] = [
		{ value: 'all', label: 'All' },
		{ value: 'completed', label: 'Completed' },
		{ value: 'in_progress', label: 'In progress' },
		{ value: 'skipped', label: 'Skipped' },
		{ value: 'cancelled', label: 'Cancelled' },
		{ value: 'pending', label: 'Pending' }
	];

	let filter = $state<Filter>('all');
	const shown = $derived(filter === 'all' ? visits : visits.filter((v) => v.status === filter));
</script>

{#if visits.length > 0}
	<CollapsibleSection title="Visit history" class="mt-4">
		<div class="mb-3">
			<select
				aria-label="Visit status"
				bind:value={filter}
				class="md:hidden w-full px-3 py-2 rounded-lg border border-border bg-white text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary"
			>
				{#each FILTERS as f (f.value)}
					<option value={f.value}>{f.label}</option>
				{/each}
			</select>
			<SegmentedControl
				options={FILTERS}
				bind:value={filter}
				label="Visit status"
				class="hidden md:flex w-fit"
			/>
		</div>

		{#if shown.length === 0}
			<div class="bg-card border border-border rounded-xl p-6 text-center text-muted text-sm">
				No visits with this status
			</div>
		{:else}
			<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
				{#each shown as visit (visit.id)}
					<a
						href="/visits/{visit.id}?from=customer&propertyId={propertyId}"
						class="flex items-start justify-between gap-3 px-4 py-3 hover:bg-surface transition-colors"
					>
						<div class="min-w-0">
							<p class="text-sm font-medium text-text">
								{formatDate(visit.scheduled_date, 'weekdayYear')}
							</p>
							{#if visit.scheduled_time}
								<p class="text-xs text-muted mt-0.5">{formatTime(visit.scheduled_time)}</p>
							{/if}
							{#if visit.skip_reason}
								<p class="text-xs text-muted mt-0.5 italic">"{visit.skip_reason}"</p>
							{/if}
						</div>
						<div class="flex items-center gap-2 flex-shrink-0">
							{#if visit.hasChecklist}
								<span class="p-1.5 bg-primary/10 text-primary rounded-lg" title="Has checklist">
									<Icon name="check-square" size={14} />
								</span>
							{/if}
							{#if visit.invoiceStatus}
								<InvoiceStatusBadge status={visit.invoiceStatus} prefix="$" />
							{/if}
							<StatusBadge status={visit.status} />
							<Icon name="chevron-right" size={14} class="text-muted" />
						</div>
					</a>
				{/each}
			</div>
		{/if}
	</CollapsibleSection>
{/if}
