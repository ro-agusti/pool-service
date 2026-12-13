<script lang="ts">
	import { PLAN_TIME_SLOTS, RECURRENCES, WEEKDAYS } from '$lib/constants';
	import { capitalize, formatTime } from '$lib/utils/format';
	import type { PoolEquipment } from '$lib/database';
	import { dayOffReason } from '$lib/utils/availability';

	type PlanValues = {
		recurrence?: string | null;
		preferred_day_of_week?: number | null;
		preferred_time?: string | null;
		technician_id?: string | null;
		notes?: string | null;
		pool_equipment?: PoolEquipment | null;
	};

	interface Props {
		values?: PlanValues;
		technicians: { id: string; name: string | null; working_days: number[] | null }[];
		/** Shown (and submitted) only when creating a plan. */
		startDate?: string;
	}

	let { values = {}, technicians, startDate }: Props = $props();

	const selectedTime = $derived(values.preferred_time?.slice(0, 5) ?? '09:00');

	// Initial values only; the selects own them after mount.
	// svelte-ignore state_referenced_locally
	let dayOfWeek = $state(values.preferred_day_of_week ?? 0);
	// svelte-ignore state_referenced_locally
	let technicianId = $state(values.technician_id ?? technicians[0]?.id ?? '');

	const conflict = $derived.by(() => {
		const tech = technicians.find((t) => t.id === technicianId);
		return tech ? dayOffReason(tech, dayOfWeek) : null;
	});

	const equipmentFields = [
		{ key: 'pump', label: 'Pump', placeholder: 'e.g. Pentair WhisperFlo 1.5HP' },
		{ key: 'filter', label: 'Filter', placeholder: 'e.g. Hayward Pro-Series Sand Filter' },
		{ key: 'chlorinator', label: 'Chlorinator', placeholder: 'e.g. Zodiac LM2-24 Salt Chlorinator' }
	] as const;
</script>

<div>
	<label for="recurrence" class="form-label">Recurrence</label>
	<select id="recurrence" name="recurrence" required class="form-input">
		{#each RECURRENCES as r (r)}
			<option value={r} selected={values.recurrence === r}>{capitalize(r)}</option>
		{/each}
	</select>
</div>

<div class="grid grid-cols-2 gap-3">
	<div>
		<label for="preferred_day_of_week" class="form-label">Preferred day</label>
		<select
			id="preferred_day_of_week"
			name="preferred_day_of_week"
			required
			class="form-input"
			bind:value={dayOfWeek}
		>
			{#each WEEKDAYS as day, i (day)}
				<option value={i}>{day}</option>
			{/each}
		</select>
	</div>
	<div>
		<label for="preferred_time" class="form-label">Preferred time</label>
		<select id="preferred_time" name="preferred_time" required class="form-input">
			{#each PLAN_TIME_SLOTS as t (t)}
				<option value={t} selected={selectedTime === t}>{formatTime(t)}</option>
			{/each}
		</select>
	</div>
</div>

{#if startDate}
	<div>
		<label for="start_date" class="form-label">Start date</label>
		<input
			id="start_date"
			name="start_date"
			type="date"
			required
			value={startDate}
			class="form-input"
		/>
	</div>
{/if}

{#if technicians.length > 0}
	<div>
		<label for="technician_id" class="form-label">Technician</label>
		<select
			id="technician_id"
			name="technician_id"
			required
			class="form-input"
			bind:value={technicianId}
		>
			{#each technicians as tech (tech.id)}
				<option value={tech.id}
					>{tech.name}{dayOffReason(tech, dayOfWeek)
						? ` (doesn't work ${WEEKDAYS[dayOfWeek]}s)`
						: ''}</option
				>
			{/each}
		</select>
		{#if conflict}
			<div
				role="alert"
				class="mt-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800"
			>
				<p class="font-medium">⚠️ Scheduling conflict</p>
				<p class="mt-0.5">
					{conflict}. Every visit generated for this plan will land on their day off. Pick another
					day or technician.
				</p>
			</div>
		{/if}
	</div>
{/if}

<div>
	<label for="notes" class="form-label">Notes</label>
	<textarea
		id="notes"
		name="notes"
		rows="2"
		class="form-input resize-none"
		placeholder="Any notes for this service plan...">{values.notes ?? ''}</textarea
	>
</div>

<div class="border-t border-border pt-4">
	<p class="text-sm font-medium text-text mb-3">Pool equipment</p>
	<div class="space-y-3">
		{#each equipmentFields as field (field.key)}
			<div>
				<label for={field.key} class="block text-xs font-medium text-muted mb-1"
					>{field.label}</label
				>
				<input
					id={field.key}
					name={field.key}
					type="text"
					value={values.pool_equipment?.[field.key] ?? ''}
					class="form-input"
					placeholder={field.placeholder}
				/>
			</div>
		{/each}
	</div>
</div>
