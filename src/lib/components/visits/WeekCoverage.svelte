<!--
	Admin "Weekly coverage": per day, each technician's visit count and suburbs, unassigned
	visits, and day-off conflicts.
-->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import type { CoverageDay, TechCoverage } from '$lib/types/visits';
	import { formatDate } from '$lib/utils/format';

	interface Props {
		days: CoverageDay[];
		today: string;
		onselectday: (date: string) => void;
	}

	let { days, today, onselectday }: Props = $props();

	const plural = (n: number, word: string) => `${n} ${word}${n !== 1 ? 's' : ''}`;
	const isConflict = (t: TechCoverage) => !t.worksThisDay && t.visits > 0;
</script>

<div class="space-y-3">
	{#each days as day (day.date)}
		{@const totalVisits = day.techGroups.reduce((s, t) => s + t.visits, 0) + day.unassigned}
		<div class="bg-card border border-border rounded-xl overflow-hidden">
			<button
				onclick={() => onselectday(day.date)}
				class="w-full flex items-center justify-between px-4 py-3 border-b border-border hover:bg-surface transition-colors text-left"
			>
				<div class="flex items-center gap-2">
					<p class="text-sm font-semibold text-text">
						{day.date === today ? 'Today' : formatDate(day.date, 'weekdayLong')}
					</p>
					{#if day.date === today}
						<span class="text-xs px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">Today</span>
					{/if}
				</div>
				<span class="text-xs text-muted">{plural(totalVisits, 'visit')}</span>
			</button>
			{#if day.unassigned > 0}
				<div class="px-4 py-2 bg-red-50 border-b border-red-100 flex items-center gap-2">
					<Icon name="alert-circle" size={14} stroke="#EF4444" />
					<p class="text-xs text-red-600 font-medium">
						{plural(day.unassigned, 'unassigned visit')}
					</p>
				</div>
			{/if}
			<div class="divide-y divide-border">
				{#each day.techGroups as tech (tech.techId)}
					{#if tech.worksThisDay || tech.visits > 0}
						<div class="px-4 py-2.5 flex items-start gap-3 {isConflict(tech) ? 'bg-amber-50' : ''}">
							<div class="flex-shrink-0 mt-1">
								{#if isConflict(tech)}
									<span title={tech.conflictReason ?? 'Day off but has visits'}>⚠️</span>
								{:else if tech.visits === 0}
									<span class="w-2 h-2 rounded-full bg-slate-200 inline-block"></span>
								{:else}
									<span class="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
								{/if}
							</div>
							<div class="flex-1 min-w-0">
								<div class="flex items-center gap-2 flex-wrap">
									<p class="text-sm font-medium text-text">{tech.techName}</p>
									<span class="text-xs text-muted">
										{tech.visits === 0 ? 'no visits' : plural(tech.visits, 'visit')}
									</span>
									{#if isConflict(tech)}
										<span
											class="text-xs px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200"
											>conflict</span
										>
									{/if}
								</div>
								{#if tech.conflictReason}
									<p class="text-xs text-amber-700 mt-0.5">{tech.conflictReason}</p>
								{/if}
								{#if tech.suburbs.length > 0}
									<p class="text-xs text-muted mt-0.5 truncate">{tech.suburbs.join(' · ')}</p>
								{/if}
							</div>
							{#if tech.visits > 0}
								<button
									onclick={() => onselectday(day.date)}
									class="text-xs text-primary hover:underline flex-shrink-0 mt-0.5"
								>
									View →
								</button>
							{/if}
						</div>
					{/if}
				{/each}
			</div>
		</div>
	{/each}
</div>
