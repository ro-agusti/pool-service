<!--
	Overdue pending/skipped visits with actions: move to `targetDate`, reschedule (date +
	technician) and cancel. Posts to the `?/moveToDay`, `?/rescheduleVisit` and `?/cancelVisit`
	actions of the visits page.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import ReschedulePanel, { type RescheduleTechnician } from './ReschedulePanel.svelte';
	import { dayOffReasonOn } from '$lib/utils/availability';

	interface BacklogVisit {
		id: string;
		status: string;
		scheduled_date: string;
		skip_reason: string | null;
		technician_id: string | null;
		technician_name: string | null;
		properties: { address: string | null; customers: { name: string | null } | null } | null;
	}

	interface Props {
		visits: BacklogVisit[];
		/** Empty for technicians: rescheduling is admin-only. */
		technicians: RescheduleTechnician[];
		/** Date the quick "→" button moves a visit to ('YYYY-MM-DD'). */
		targetDate: string;
		today: string;
	}

	let { visits, technicians, targetDate, today }: Props = $props();

	let rescheduleVisitId = $state<string | null>(null);

	const targetLabel = $derived(
		targetDate === today
			? 'Today'
			: new Date(targetDate + 'T00:00:00').toLocaleDateString('en-AU', {
					day: 'numeric',
					month: 'short'
				})
	);

	/** Conflict if the visit is moved to `targetDate` with its current technician. */
	function moveConflict(technicianId: string | null): string | null {
		const tech = technicians.find((t) => t.id === technicianId);
		return tech ? dayOffReasonOn(tech, targetDate) : null;
	}

	function formatShort(date: string): string {
		return new Date(date + 'T00:00:00').toLocaleDateString('en-AU', {
			weekday: 'short',
			day: 'numeric',
			month: 'short'
		});
	}
</script>

{#if visits.length > 0}
	<div class="mt-6 mb-3 flex items-center gap-2">
		<h2 class="text-base font-medium text-text">Backlog</h2>
		<span class="text-xs px-1.5 py-0.5 rounded-full bg-red-50 text-danger border border-red-200"
			>{visits.length}</span
		>
	</div>
	<div class="bg-card border border-border rounded-xl overflow-hidden">
		{#each visits as visit, i (visit.id)}
			{@const conflict = moveConflict(visit.technician_id)}
			<div class="px-4 py-3 {i !== 0 ? 'border-t border-border' : ''}">
				<div class="flex items-start justify-between gap-3">
					<div class="min-w-0">
						<p class="text-sm font-medium text-text truncate">
							{visit.properties?.customers?.name ?? '—'}
						</p>
						<p class="text-xs text-muted truncate">{visit.properties?.address}</p>
						{#if visit.technician_name}
							<p class="text-xs text-muted mt-0.5">👤 {visit.technician_name}</p>
						{/if}
						{#if conflict}
							<p class="text-xs text-amber-700 mt-0.5">⚠️ {targetLabel}: {conflict}</p>
						{/if}
						<p class="text-xs text-danger mt-0.5">
							{formatShort(visit.scheduled_date)}
							{#if visit.skip_reason}· {visit.skip_reason}{/if}
						</p>
					</div>
					<div class="flex items-center gap-1 flex-shrink-0">
						<StatusBadge status={visit.status} />
						<form method="POST" action="?/moveToDay" use:enhance>
							<input type="hidden" name="visitId" value={visit.id} />
							<input type="hidden" name="targetDate" value={targetDate} />
							<button
								type="submit"
								title={conflict ? `Conflict: ${conflict}` : undefined}
								class="px-2 py-1 text-xs border rounded-lg transition-colors {conflict
									? 'text-amber-700 border-amber-300 bg-amber-50 hover:bg-amber-100'
									: 'text-primary border-primary/30 hover:bg-primary/5'}"
							>
								{conflict ? '⚠️ ' : ''}→ {targetLabel}
							</button>
						</form>
						{#if technicians.length > 0}
							<button
								type="button"
								onclick={() => (rescheduleVisitId = visit.id)}
								class="px-2 py-1 text-xs text-muted border border-border rounded-lg hover:bg-surface transition-colors"
							>
								Reschedule
							</button>
						{/if}
						<form method="POST" action="?/cancelVisit" use:enhance>
							<input type="hidden" name="visitId" value={visit.id} />
							<button
								type="submit"
								aria-label="Cancel visit"
								title="Cancel visit"
								class="p-1.5 text-muted hover:text-danger border border-border rounded-lg hover:bg-red-50 transition-colors"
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
						</form>
					</div>
				</div>
			</div>
			{#if rescheduleVisitId === visit.id}
				<ReschedulePanel
					visitId={visit.id}
					{technicians}
					initialDate={targetDate}
					initialTechId={visit.technician_id}
					onclose={() => (rescheduleVisitId = null)}
				/>
			{/if}
		{/each}
	</div>
{/if}
