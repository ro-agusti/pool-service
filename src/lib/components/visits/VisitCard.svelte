<!--
	A visit in the day view: customer, address, plan, technician, time, status and invoice, plus
	Start / Skip / Reschedule actions. Posts to `?/startVisit` and `?/skipVisit` of the visits
	page; rescheduling is handled by ReschedulePanel.
-->
<script lang="ts" module>
	export interface DayVisit {
		id: string;
		status: string;
		scheduled_time: string | null;
		technician_id: string | null;
		technician_name: string | null;
		service_plans: { recurrence: string; preferred_day_of_week: number } | null;
		properties: {
			address: string | null;
			suburb: string | null;
			customers: { name: string | null } | null;
		} | null;
		invoices: { status: string | null }[] | null;
	}

	/** Which inline panel is open under a card. */
	export type VisitPanel = 'skip' | 'reschedule' | null;
</script>

<script lang="ts">
	import { enhance } from '$app/forms';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import ReschedulePanel, { type RescheduleTechnician } from './ReschedulePanel.svelte';
	import { formatRecurrence, formatTime } from '$lib/utils/format';

	interface Props {
		visit: DayVisit;
		technicians: RescheduleTechnician[];
		/** Date preselected when rescheduling. */
		selectedDate: string;
		/** Open panel for this card; the page keeps only one open at a time. */
		panel: VisitPanel;
		onpanel: (panel: VisitPanel) => void;
	}

	let { visit, technicians, selectedDate, panel, onpanel }: Props = $props();

	let skipReason = $state('');

	const opensDetail = $derived(visit.status === 'in_progress' || visit.status === 'completed');
	const actionable = $derived(['pending', 'skipped', 'in_progress'].includes(visit.status));
	const invoice = $derived(visit.invoices?.[0]);
</script>

<div class="bg-card border border-border rounded-xl overflow-hidden">
	<svelte:element
		this={opensDetail ? 'a' : 'div'}
		href={opensDetail ? `/visits/${visit.id}` : undefined}
		class="block px-4 py-3"
	>
		<div class="flex items-start justify-between gap-3">
			<div class="min-w-0">
				<p class="text-sm font-medium text-text truncate">
					{visit.properties?.customers?.name ?? '—'}
				</p>
				<p class="text-xs text-muted mt-0.5 truncate">
					{visit.properties?.address}{#if visit.properties?.suburb}, {visit.properties.suburb}{/if}
				</p>
				{#if visit.service_plans}
					<p class="text-xs text-primary mt-0.5">{formatRecurrence(visit.service_plans)}</p>
				{/if}
				{#if visit.technician_name}
					<p class="text-xs text-muted mt-0.5">👤 {visit.technician_name}</p>
				{/if}
				{#if visit.scheduled_time}
					<p class="text-xs text-muted mt-1">{formatTime(visit.scheduled_time)}</p>
				{/if}
			</div>
			<div class="flex flex-col items-end gap-1 flex-shrink-0">
				<StatusBadge status={visit.status} />
				{#if invoice}
					<span
						class="text-xs px-2 py-0.5 rounded-full border capitalize {invoice.status === 'paid'
							? 'bg-green-50 text-green-600 border-green-200'
							: 'bg-amber-50 text-amber-600 border-amber-200'}"
					>
						$ {invoice.status}
					</span>
				{/if}
			</div>
		</div>
	</svelte:element>

	{#if panel === 'skip'}
		<div class="px-4 pb-3 border-t border-border">
			<form
				method="POST"
				action="?/skipVisit"
				use:enhance={() => {
					return async ({ update }) => {
						await update();
						onpanel(null);
						skipReason = '';
					};
				}}
			>
				<input type="hidden" name="visitId" value={visit.id} />
				<p class="text-xs text-muted mt-3 mb-2">Why are you skipping?</p>
				<textarea
					name="skipReason"
					bind:value={skipReason}
					rows="2"
					placeholder="e.g. Gate locked, no access"
					class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary resize-none"
				></textarea>
				<div class="flex gap-2 mt-2">
					<button
						type="submit"
						class="flex-1 py-1.5 bg-slate-100 text-slate-600 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-200 transition-colors"
					>
						Confirm skip
					</button>
					<button
						type="button"
						onclick={() => onpanel(null)}
						class="py-1.5 px-3 border border-border text-xs rounded-lg hover:bg-surface transition-colors"
					>
						Cancel
					</button>
				</div>
			</form>
		</div>
	{:else if panel === 'reschedule'}
		<ReschedulePanel
			visitId={visit.id}
			{technicians}
			initialDate={selectedDate}
			initialTechId={visit.technician_id}
			onclose={() => onpanel(null)}
		/>
	{:else if actionable}
		<div class="px-4 pb-3 flex gap-2 border-t border-border pt-3">
			{#if visit.status !== 'in_progress'}
				<form method="POST" action="?/startVisit" use:enhance class="flex-1">
					<input type="hidden" name="visitId" value={visit.id} />
					<button
						type="submit"
						class="w-full py-2 bg-primary text-white text-xs font-medium rounded-lg hover:bg-primary-dark transition-colors"
					>
						Start visit
					</button>
				</form>
				<button
					type="button"
					onclick={() => {
						skipReason = '';
						onpanel('skip');
					}}
					class="py-2 px-4 border border-border text-xs text-muted rounded-lg hover:bg-surface transition-colors"
				>
					Skip
				</button>
			{/if}
			<button
				type="button"
				onclick={() => onpanel('reschedule')}
				class="py-2 px-4 border border-border text-xs text-muted rounded-lg hover:bg-surface transition-colors"
			>
				Reschedule
			</button>
		</div>
	{/if}
</div>
