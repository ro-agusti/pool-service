<!--
	"What should I do next?": picks the next stop (or a nearby overdue visit) with the rules in
	$lib/next-step and shows it with Navigate / Open visit actions.
-->
<script lang="ts" module>
	export interface OverdueVisit {
		id: string;
		scheduled_date: string;
		properties: {
			address: string | null;
			suburb: string | null;
			lat: number | null;
			lng: number | null;
			customers: { name: string | null } | null;
		} | null;
	}
</script>

<script lang="ts">
	import { openDirections } from '$lib/google-maps';
	import { nextStep } from '$lib/next-step';
	import type { RouteOrigin, RouteStop } from '$lib/types/route';
	import { daysBetween } from '$lib/utils/dates';

	interface Props {
		origin: RouteOrigin | null;
		stops: RouteStop[];
		/** Overdue visits the suggestion may pick instead. */
		backlog: OverdueVisit[];
		selectedDate: string;
	}

	let { origin, stops, backlog, selectedDate }: Props = $props();

	let open = $state(false);

	// Recomputed as visits change status, so an open suggestion stays current.
	const suggestion = $derived(
		nextStep({
			origin,
			stops,
			overdue: backlog.map((v) => ({
				visitId: v.id,
				customerName: v.properties?.customers?.name ?? null,
				address: v.properties?.address ?? null,
				lat: v.properties?.lat ?? null,
				lng: v.properties?.lng ?? null,
				daysOverdue: daysBetween(v.scheduled_date, selectedDate)
			}))
		})
	);
</script>

<div class="mb-4">
	<button
		type="button"
		onclick={() => (open = true)}
		class="w-full py-2.5 flex items-center justify-center gap-2 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 transition-colors"
	>
		What should I do next?
	</button>

	{#if open}
		{@const s = suggestion}
		<div class="mt-3 bg-slate-900 text-white rounded-xl p-4">
			<p class="text-sm font-medium mb-1">{s.title}</p>
			<p class="text-xs text-slate-400 mb-3">{s.reason}</p>
			<div class="flex gap-2">
				{#if s.lat != null && s.lng != null}
					<button
						type="button"
						onclick={() => openDirections(s)}
						class="flex-1 py-2 bg-primary text-white text-xs font-medium rounded-lg hover:bg-primary-dark transition-colors"
					>
						Navigate →
					</button>
				{/if}
				{#if s.visitId}
					<a
						href="/visits/{s.visitId}?from=route"
						class="flex-1 py-2 bg-white/10 text-white text-xs font-medium rounded-lg hover:bg-white/20 transition-colors text-center"
					>
						Open visit
					</a>
				{/if}
				<button
					type="button"
					aria-label="Dismiss suggestion"
					onclick={() => (open = false)}
					class="py-2 px-3 bg-white/10 text-white text-xs rounded-lg hover:bg-white/20 transition-colors"
				>
					✕
				</button>
			</div>
		</div>
	{/if}
</div>
