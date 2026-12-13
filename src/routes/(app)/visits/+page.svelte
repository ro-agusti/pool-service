<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { PageData } from './$types';
	import { addDays, toISODate } from '$lib/utils/dates';
	import { formatDate, formatDayLabel } from '$lib/utils/format';
	import Icon from '$lib/components/Icon.svelte';
	import Backlog from '$lib/components/visits/Backlog.svelte';
	import MonthCalendar from '$lib/components/visits/MonthCalendar.svelte';
	import VisitCard, { type VisitPanel } from '$lib/components/visits/VisitCard.svelte';
	import VisitRow from '$lib/components/visits/VisitRow.svelte';
	import WeekCoverage from '$lib/components/visits/WeekCoverage.svelte';
	import WeekStrip from '$lib/components/visits/WeekStrip.svelte';

	let { data }: { data: PageData } = $props();
	let {
		visits,
		backlog,
		selectedDate,
		today,
		weekDates,
		weeklyCoverage,
		monthMap,
		monthYear,
		technicians
	} = $derived(data);

	/** Only one Skip / Reschedule panel open at a time. */
	let openPanel = $state<{ visitId: string; panel: VisitPanel } | null>(null);

	type View = 'day' | 'week' | 'month';
	const VIEWS: readonly View[] = ['day', 'week', 'month'];
	let view = $derived.by((): View => {
		const v = page.url.searchParams.get('view');
		return VIEWS.find((x) => x === v) ?? 'day';
	});

	/** Navigate keeping the view in the URL (`day` is the default, so it's omitted). */
	function navigate(date: string, nextView: View = view) {
		const viewParam = nextView === 'day' ? '' : `&view=${nextView}`;
		goto(`?date=${date}${viewParam}`, { noScroll: true });
	}

	function changeWeek(offset: number) {
		navigate(addDays(selectedDate, offset * 7));
	}

	function changeMonth(offset: number) {
		const index = monthYear.year * 12 + (monthYear.month - 1) + offset;
		navigate(toISODate(Math.floor(index / 12), (index % 12) + 1, 1));
	}

	let completedCount = $derived(visits.filter((v) => v.status === 'completed').length);
</script>

<div>
	<!-- View toggle -->
	<div class="flex items-center gap-1 mb-4 bg-surface border border-border rounded-lg p-1 w-fit">
		{#each VIEWS as v (v)}
			<button
				onclick={() => navigate(selectedDate, v)}
				class="px-3 py-1 text-sm rounded-md transition-colors capitalize {view === v
					? 'bg-white text-text font-medium shadow-sm'
					: 'text-muted hover:text-text'}"
			>
				{v}
			</button>
		{/each}
	</div>

	{#if view === 'week'}
		<div class="mb-4 flex items-center justify-between">
			<div>
				<h1 class="text-xl font-semibold text-text">Weekly coverage</h1>
				<p class="text-sm text-muted">
					{formatDate(weekDates[0].date)} – {formatDate(weekDates[6].date)}
				</p>
			</div>
			<div class="flex gap-1">
				{#each [-1, 1] as offset (offset)}
					<button
						aria-label={offset < 0 ? 'Previous week' : 'Next week'}
						onclick={() => changeWeek(offset)}
						class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
					>
						<Icon name={offset < 0 ? 'chevron-left' : 'chevron-right'} />
					</button>
				{/each}
			</div>
		</div>

		<WeekCoverage
			days={weeklyCoverage ?? []}
			{today}
			onselectday={(date) => navigate(date, 'day')}
		/>
	{:else if view === 'month'}
		<MonthCalendar
			{monthYear}
			{monthMap}
			{selectedDate}
			{today}
			onselect={(date) => navigate(date)}
			onchangemonth={changeMonth}
		/>

		{#if visits.length > 0}
			<div class="mb-3">
				<h2 class="text-base font-medium text-text">{formatDayLabel(selectedDate, today)}</h2>
				<p class="text-xs text-muted">{completedCount}/{visits.length} completed</p>
			</div>
			<div class="space-y-2 mb-6">
				{#each visits as visit (visit.id)}
					<VisitRow {visit} />
				{/each}
			</div>
		{:else if selectedDate}
			<p class="text-sm text-muted text-center py-6">
				No visits on {formatDayLabel(selectedDate, today)}
			</p>
		{/if}
	{:else}
		<WeekStrip
			{weekDates}
			{selectedDate}
			{today}
			onselect={(date) => navigate(date)}
			onchangeweek={changeWeek}
		/>

		<div class="mb-4">
			<h1 class="text-xl font-semibold text-text">{formatDayLabel(selectedDate, today)}</h1>
			<p class="text-sm text-muted">{completedCount}/{visits.length} completed</p>
		</div>

		{#if visits.length === 0}
			<div class="bg-card border border-border rounded-xl p-10 text-center text-muted text-sm mb-6">
				No visits scheduled for this day
			</div>
		{:else}
			<div class="space-y-3 mb-6">
				{#each visits as visit (visit.id)}
					<VisitCard
						{visit}
						{technicians}
						{selectedDate}
						panel={openPanel?.visitId === visit.id ? openPanel.panel : null}
						onpanel={(panel) => (openPanel = panel ? { visitId: visit.id, panel } : null)}
					/>
				{/each}
			</div>
		{/if}
	{/if}

	<Backlog visits={backlog} {technicians} targetDate={selectedDate} {today} />
</div>
