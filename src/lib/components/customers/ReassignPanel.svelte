<!--
	Selected property on the map: current technician and plan, and a form to reassign the plan.
	Posts to `?/reassignTechnician`.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import { UNASSIGNED_COLOR, WEEKDAYS_SHORT } from '$lib/constants';

	interface Props {
		property: {
			id: string;
			address: string | null;
			suburb: string | null;
			technician_id: string | null;
			technician_name: string | null;
			customers: { id: string; name: string | null } | null;
			active_plan: { id: string; recurrence: string; preferred_day_of_week: number } | null;
		};
		technicians: { id: string; name: string | null }[];
		colors: Record<string, string>;
		onclose: () => void;
		/** After the plan was reassigned. */
		onreassigned: () => void;
	}

	let { property, technicians, colors, onclose, onreassigned }: Props = $props();

	// Initial value only; the select owns it (the panel is remounted per property).
	// svelte-ignore state_referenced_locally
	let techId = $state(property.technician_id ?? '');
	let saving = $state(false);
</script>

<div class="bg-card border border-border rounded-xl p-4 mb-4">
	<div class="flex items-start justify-between mb-3">
		<div>
			<p class="text-sm font-semibold text-text">{property.customers?.name}</p>
			<p class="text-xs text-muted">
				{property.address}{#if property.suburb}, {property.suburb}{/if}
			</p>
		</div>
		<button
			aria-label="Close"
			onclick={onclose}
			class="p-1 text-muted hover:text-text transition-colors"
		>
			<Icon name="x" />
		</button>
	</div>
	{#if property.active_plan}
		<div class="mb-3">
			<p class="text-xs text-muted mb-1">Current technician</p>
			<div class="flex items-center gap-2">
				{#if property.technician_id}
					<span
						class="w-3 h-3 rounded-full flex-shrink-0"
						style="background-color: {colors[property.technician_id] ?? UNASSIGNED_COLOR}"
					></span>
				{/if}
				<p class="text-sm text-text">{property.technician_name ?? 'Unassigned'}</p>
			</div>
			<p class="text-xs text-muted mt-1 capitalize">
				{property.active_plan.recurrence} · {WEEKDAYS_SHORT[
					property.active_plan.preferred_day_of_week
				]}
			</p>
		</div>
		<form
			method="POST"
			action="?/reassignTechnician"
			use:enhance={() => {
				saving = true;
				return async ({ update }) => {
					await update();
					saving = false;
					onreassigned();
				};
			}}
		>
			<input type="hidden" name="planId" value={property.active_plan.id} />
			<input type="hidden" name="propertyId" value={property.id} />
			<label for="reassign-tech" class="block text-xs text-muted mb-1">Reassign to</label>
			<div class="flex gap-2">
				<select
					id="reassign-tech"
					name="technicianId"
					bind:value={techId}
					class="flex-1 px-3 py-2 text-sm border border-border rounded-lg bg-white text-text focus:outline-none focus:ring-2 focus:ring-primary"
				>
					{#each technicians as tech (tech.id)}
						<option value={tech.id}>{tech.name}</option>
					{/each}
				</select>
				<button
					type="submit"
					disabled={saving || !techId}
					class="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
				>
					{saving ? 'Saving…' : 'Reassign'}
				</button>
			</div>
			<p class="text-xs text-muted mt-2">
				This will update the service plan and regenerate future visits.
			</p>
		</form>
	{:else}
		<p class="text-xs text-muted">
			No active service plan — <a
				href="/customers/{property.customers?.id}/properties/{property.id}/plans/new"
				class="text-primary underline">add one</a
			>.
		</p>
	{/if}
</div>
