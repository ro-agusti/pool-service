<!-- A service plan: recurrence, day/time, technician, equipment, notes, with edit and delete for admins. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import FormError from '$lib/components/FormError.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { WEEKDAYS } from '$lib/constants';
	import type { PoolEquipment } from '$lib/database';
	import { formatTime } from '$lib/utils/format';

	interface Props {
		plan: {
			id: string;
			active: boolean | null;
			recurrence: string;
			preferred_day_of_week: number;
			preferred_time: string | null;
			technician_name?: string | null;
			pool_equipment: PoolEquipment | null;
			notes: string | null;
		};
		/** `/customers/<id>/properties/<id>/plans/<id>` */
		planHref: string;
		/** Shows edit and delete. */
		isAdmin: boolean;
	}

	let { plan, planHref, isAdmin }: Props = $props();

	/** Set when the delete action fails. It posts to the edit page, so this page's `form` never sees it. */
	let deleteError = $state<string | null>(null);

	const equipment = $derived(
		[
			['Pump', plan.pool_equipment?.pump],
			['Filter', plan.pool_equipment?.filter],
			['Chlorinator', plan.pool_equipment?.chlorinator]
		].filter((e): e is [string, string] => !!e[1])
	);
</script>

<div class="px-4 py-3">
	<div class="flex items-start justify-between">
		<div>
			<p class="text-sm font-medium text-text capitalize">{plan.recurrence}</p>
			<p class="text-sm text-muted mt-1">
				Every {WEEKDAYS[plan.preferred_day_of_week]} at {formatTime(plan.preferred_time)}
			</p>
			{#if plan.technician_name}
				<p class="text-xs text-muted mt-0.5">👤 {plan.technician_name}</p>
			{/if}
			{#if equipment.length > 0}
				<div class="mt-2 space-y-0.5">
					{#each equipment as [label, value] (label)}
						<p class="text-xs text-muted">{label}: <span class="text-text">{value}</span></p>
					{/each}
				</div>
			{/if}
			{#if plan.notes}<p class="text-xs text-muted mt-1">{plan.notes}</p>{/if}
		</div>
		<div class="flex items-center gap-1">
			<span
				class="text-xs px-2 py-0.5 rounded-full {plan.active
					? 'bg-green-100 text-green-700'
					: 'bg-slate-100 text-slate-500'}"
			>
				{plan.active ? 'Active' : 'Inactive'}
			</span>
			{#if isAdmin}
				<a
					href="{planHref}/edit"
					aria-label="Edit plan"
					class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
				>
					<Icon name="edit" size={14} />
				</a>
				<form
					method="POST"
					action="{planHref}/edit?/delete"
					use:enhance={() => {
						deleteError = null;
						return async ({ result, update }) => {
							if (result.type === 'failure') {
								deleteError =
									(result.data?.error as string | undefined) ?? 'Could not delete the plan.';
							} else if (result.type === 'error') {
								deleteError = 'Could not delete the plan.';
							} else {
								await update();
							}
						};
					}}
				>
					<button
						type="submit"
						aria-label="Delete plan"
						class="p-2 border border-border rounded-lg text-muted hover:text-danger hover:bg-red-50 transition-colors"
					>
						<Icon name="trash" size={14} />
					</button>
				</form>
			{/if}
		</div>
	</div>
	<FormError message={deleteError} class="mt-2" />
</div>
