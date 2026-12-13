<!-- Month grid (Mon-first) with up to 4 dots per day (green = completed) and a legend. -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { WEEKDAYS_SHORT } from '$lib/constants';
	import { dayOfWeek, daysInMonth, toISODate } from '$lib/utils/dates';
	import { formatDate } from '$lib/utils/format';

	interface Props {
		/** month is 1-12. */
		monthYear: { year: number; month: number };
		/** Visit counts per 'YYYY-MM-DD'. */
		monthMap: Record<string, { total: number; completed: number }>;
		selectedDate: string;
		today: string;
		onselect: (date: string) => void;
		/** -1 = previous month, 1 = next month. */
		onchangemonth: (offset: number) => void;
	}

	let { monthYear, monthMap, selectedDate, today, onselect, onchangemonth }: Props = $props();

	/** Dates of the month padded with nulls to whole Mon → Sun weeks. */
	const cells = $derived.by(() => {
		const { year, month } = monthYear;
		const result: (string | null)[] = Array(dayOfWeek(toISODate(year, month, 1))).fill(null);
		for (let d = 1; d <= daysInMonth(year, month); d++) result.push(toISODate(year, month, d));
		while (result.length % 7 !== 0) result.push(null);
		return result;
	});
</script>

<div class="bg-card border border-border rounded-xl overflow-hidden mb-6">
	<div class="flex items-center justify-between px-4 py-3 border-b border-border">
		<button
			aria-label="Previous month"
			onclick={() => onchangemonth(-1)}
			class="p-1 text-muted hover:text-text transition-colors"
		>
			<Icon name="chevron-left" />
		</button>
		<p class="text-sm font-medium text-text">
			{formatDate(toISODate(monthYear.year, monthYear.month, 1), 'monthYear')}
		</p>
		<button
			aria-label="Next month"
			onclick={() => onchangemonth(1)}
			class="p-1 text-muted hover:text-text transition-colors"
		>
			<Icon name="chevron-right" />
		</button>
	</div>
	<div class="grid grid-cols-7 border-b border-border">
		{#each WEEKDAYS_SHORT as d (d)}
			<div class="py-2 text-center text-xs text-muted font-medium">{d}</div>
		{/each}
	</div>
	<div class="grid grid-cols-7">
		{#each cells as cell, i (i)}
			{@const borderR = i % 7 !== 6 ? 'border-r' : ''}
			{#if cell === null}
				<div class="min-h-[52px] {borderR} border-b border-border/50 bg-surface/50"></div>
			{:else}
				{@const info = monthMap[cell]}
				{@const isSelected = cell === selectedDate}
				<button
					onclick={() => onselect(cell)}
					class="min-h-[52px] p-1.5 flex flex-col items-center gap-1 transition-colors {borderR} border-b border-border/50 {isSelected
						? 'bg-primary/10'
						: 'hover:bg-surface'}"
				>
					<span
						class="w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium {isSelected
							? 'bg-primary text-white'
							: cell === today
								? 'text-primary font-bold'
								: 'text-text'}"
					>
						{Number(cell.split('-')[2])}
					</span>
					{#if info}
						<div class="flex gap-0.5 flex-wrap justify-center">
							{#each { length: Math.min(info.total, 4) }, j (j)}
								<span
									class="w-1.5 h-1.5 rounded-full {j < info.completed
										? 'bg-green-500'
										: 'bg-primary'}"
								></span>
							{/each}
							{#if info.total > 4}
								<span class="text-[9px] text-muted leading-none">+{info.total - 4}</span>
							{/if}
						</div>
					{/if}
				</button>
			{/if}
		{/each}
	</div>
</div>
<div class="flex items-center gap-4 mb-6 px-1">
	<div class="flex items-center gap-1.5 text-xs text-muted">
		<span class="w-2 h-2 rounded-full bg-primary"></span> Pending
	</div>
	<div class="flex items-center gap-1.5 text-xs text-muted">
		<span class="w-2 h-2 rounded-full bg-green-500"></span> Completed
	</div>
</div>
