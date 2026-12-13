<!--
	A nearby pending visit: number, customer, address, when and how far, and "Add to today".
	The form's id (`move-form-<visitId>`) lets the map's InfoWindow button submit it.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import { formatDate } from '$lib/utils/format';

	interface Props {
		visit: {
			id: string;
			scheduled_date: string;
			distanceKm: number | null;
			properties: {
				address: string | null;
				suburb: string | null;
				customers: { name: string | null } | null;
			} | null;
		};
		number: number;
		today: string;
		/** Date the visit is moved to. */
		toDate: string;
		selected: boolean;
	}

	let { visit, number, today, toDate, selected }: Props = $props();

	/** 'Today', 'Tomorrow' or 'In N days'. */
	function relativeDay(date: string): string {
		const days = Math.round(
			(Date.parse(date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86_400_000
		);
		return days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
	}
</script>

<div
	class="bg-card border border-border rounded-xl px-4 py-3 {selected ? 'ring-2 ring-primary' : ''}"
>
	<div class="flex items-center gap-3">
		<div class="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
			<span class="text-white text-sm font-bold">{number}</span>
		</div>
		<div class="flex-1 min-w-0">
			<p class="text-sm font-medium text-text truncate">
				{visit.properties?.customers?.name ?? '—'}
			</p>
			<p class="text-xs text-muted truncate">
				{visit.properties?.address}{#if visit.properties?.suburb}, {visit.properties.suburb}{/if}
			</p>
			<div class="flex flex-wrap items-center gap-x-2 mt-0.5">
				<span class="text-xs text-primary font-medium">{relativeDay(visit.scheduled_date)}</span>
				<span class="text-xs text-muted">· {formatDate(visit.scheduled_date, 'weekday')}</span>
				{#if visit.distanceKm !== null}
					<span class="text-xs text-muted">· {visit.distanceKm} km</span>
				{/if}
			</div>
		</div>
		<form
			id="move-form-{visit.id}"
			method="POST"
			action="?/moveToDay"
			use:enhance
			class="flex-shrink-0"
		>
			<input type="hidden" name="visitId" value={visit.id} />
			<input type="hidden" name="toDate" value={toDate} />
			<button
				type="submit"
				class="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-xs font-medium rounded-lg hover:bg-primary-dark transition-colors"
				title="Add to today"
			>
				<Icon name="plus" size={12} strokeWidth={2.5} />
				Add to today
			</button>
		</form>
	</div>
</div>
