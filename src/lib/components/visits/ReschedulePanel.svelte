<!-- Inline "Reschedule visit" form (new date + technician). Posts to `?/rescheduleVisit`. -->
<script lang="ts" module>
	export interface RescheduleTechnician {
		id: string;
		name: string | null;
		working_days: number[] | null;
	}
</script>

<script lang="ts">
	import { enhance } from '$app/forms';
	import { dayOffReasonOn } from '$lib/utils/availability';

	interface Props {
		visitId: string;
		technicians: RescheduleTechnician[];
		/** Date preselected when the panel opens ('YYYY-MM-DD'). */
		initialDate: string;
		/** Technician preselected when the panel opens. */
		initialTechId: string | null;
		onclose: () => void;
	}

	let { visitId, technicians, initialDate, initialTechId, onclose }: Props = $props();

	// Initial values only; the inputs own them after the panel opens.
	// svelte-ignore state_referenced_locally
	let date = $state(initialDate);
	// svelte-ignore state_referenced_locally
	let techId = $state(initialTechId ?? '');

	const conflict = $derived.by(() => {
		const tech = technicians.find((t) => t.id === techId);
		return tech ? dayOffReasonOn(tech, date) : null;
	});
</script>

<div class="px-4 pb-4 border-t border-border pt-3">
	<p class="text-xs font-medium text-text mb-3">Reschedule visit</p>
	<form
		method="POST"
		action="?/rescheduleVisit"
		use:enhance={() => {
			return async ({ update }) => {
				await update();
				onclose();
			};
		}}
	>
		<input type="hidden" name="visitId" value={visitId} />
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
			<div>
				<label for="reschedule-date-{visitId}" class="block text-xs text-muted mb-1">New date</label
				>
				<input
					id="reschedule-date-{visitId}"
					type="date"
					name="newDate"
					bind:value={date}
					class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
					required
				/>
			</div>
			<div>
				<label for="reschedule-tech-{visitId}" class="block text-xs text-muted mb-1"
					>Technician</label
				>
				<select
					id="reschedule-tech-{visitId}"
					name="newTechId"
					bind:value={techId}
					required
					class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
				>
					{#each technicians as tech (tech.id)}
						<option value={tech.id}
							>{tech.name}{dayOffReasonOn(tech, date) ? ' (day off)' : ''}</option
						>
					{/each}
				</select>
			</div>
		</div>
		{#if conflict}
			<div
				role="alert"
				class="mb-3 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800"
			>
				<p class="font-medium">⚠️ Scheduling conflict</p>
				<p class="mt-0.5">{conflict}. Pick another date or technician.</p>
			</div>
		{/if}
		<div class="flex gap-2">
			<button
				type="submit"
				class="flex-1 py-2 text-white text-xs font-medium rounded-lg transition-colors {conflict
					? 'bg-amber-500 hover:bg-amber-600'
					: 'bg-primary hover:bg-primary-dark'}"
			>
				{conflict ? 'Confirm anyway' : 'Confirm'}
			</button>
			<button
				type="button"
				onclick={onclose}
				class="py-2 px-4 border border-border text-xs rounded-lg hover:bg-surface transition-colors"
			>
				Cancel
			</button>
		</div>
	</form>
</div>
