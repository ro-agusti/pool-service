<!--
	"What should I do next?": asks POST /api/ai-day which stop (or overdue visit) to do next and
	shows the suggestion with Navigate / Open visit actions.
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
	import Spinner from '$lib/components/Spinner.svelte';
	import { openDirections } from '$lib/google-maps';
	import type { AiDayBacklogVisit, AiDayRequest, AiDaySuggestion } from '$lib/types/ai';
	import type { RouteOrigin, RouteStop } from '$lib/types/route';

	interface Props {
		origin: RouteOrigin | null;
		stops: RouteStop[];
		/** Overdue visits the suggestion may pick instead. */
		backlog: OverdueVisit[];
		selectedDate: string;
	}

	let { origin, stops, backlog, selectedDate }: Props = $props();

	let loading = $state(false);
	let suggestion = $state<AiDaySuggestion | null>(null);
	let error = $state('');

	function daysBetween(from: string, to: string): number {
		return Math.floor(
			(new Date(to + 'T00:00:00').getTime() - new Date(from + 'T00:00:00').getTime()) / 86_400_000
		);
	}

	function buildRequest(): AiDayRequest {
		return {
			currentLat: origin?.lat ?? null,
			currentLng: origin?.lng ?? null,
			currentTime: new Date().toLocaleTimeString('en-AU', { hour: '2-digit', minute: '2-digit' }),
			visits: stops.map((s) => ({
				id: s.visitId,
				address: s.address ?? '',
				suburb: s.suburb ?? '',
				customerName: s.customerName ?? '',
				status: s.status,
				estimatedArrival: s.arrival,
				lat: s.lat,
				lng: s.lng
			})),
			backlog: backlog.map(
				(v): AiDayBacklogVisit => ({
					id: v.id,
					address: v.properties?.address ?? '',
					suburb: v.properties?.suburb ?? '',
					customerName: v.properties?.customers?.name ?? '',
					daysOverdue: daysBetween(v.scheduled_date, selectedDate),
					lat: v.properties?.lat,
					lng: v.properties?.lng
				})
			)
		};
	}

	async function ask() {
		loading = true;
		error = '';
		suggestion = null;
		try {
			const res = await fetch('/api/ai-day', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(buildRequest())
			});
			if (res.status === 429) {
				error = 'Too many requests. Try again in a few minutes.';
				return;
			}
			if (!res.ok) throw new Error(`AI day request failed: ${res.status}`);
			suggestion = (await res.json()) as AiDaySuggestion;
		} catch {
			error = 'Could not get suggestion. Try again.';
		} finally {
			loading = false;
		}
	}
</script>

<div class="mb-4">
	<button
		type="button"
		onclick={ask}
		disabled={loading}
		class="w-full py-2.5 flex items-center justify-center gap-2 bg-slate-900 text-white text-sm font-medium rounded-xl hover:bg-slate-800 transition-colors disabled:opacity-50"
	>
		{#if loading}
			<Spinner size={14} />
			Thinking…
		{:else}
			✨ What should I do next?
		{/if}
	</button>

	{#if error}
		<p class="text-xs text-muted mt-2 text-center">{error}</p>
	{/if}

	{#if suggestion}
		{@const s = suggestion}
		<div class="mt-3 bg-slate-900 text-white rounded-xl p-4">
			<p class="text-sm font-medium mb-1">{s.suggestion}</p>
			{#if s.reason}
				<p class="text-xs text-slate-400 mb-3">{s.reason}</p>
			{/if}
			<div class="flex gap-2">
				{#if s.lat && s.lng}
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
					onclick={() => (suggestion = null)}
					class="py-2 px-3 bg-white/10 text-white text-xs rounded-lg hover:bg-white/20 transition-colors"
				>
					✕
				</button>
			</div>
		</div>
	{/if}
</div>
