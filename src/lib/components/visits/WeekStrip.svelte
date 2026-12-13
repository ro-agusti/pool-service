<!-- Mon → Sun day picker with week navigation and a dot on days that have visits. -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { WEEKDAYS_SHORT } from '$lib/constants';
	import { formatDate } from '$lib/utils/format';

	interface Props {
		weekDates: { date: string; hasVisits: boolean }[];
		selectedDate: string;
		today: string;
		onselect: (date: string) => void;
		/** -1 = previous week, 1 = next week. */
		onchangeweek: (offset: number) => void;
	}

	let { weekDates, selectedDate, today, onselect, onchangeweek }: Props = $props();
</script>

<div class="bg-card border border-border rounded-xl mb-6 overflow-hidden">
	<div class="flex items-center justify-between px-4 py-2 border-b border-border">
		<button
			aria-label="Previous week"
			onclick={() => onchangeweek(-1)}
			class="p-1 text-muted hover:text-text transition-colors"
		>
			<Icon name="chevron-left" />
		</button>
		<p class="text-sm font-medium text-text">{formatDate(selectedDate, 'monthYear')}</p>
		<button
			aria-label="Next week"
			onclick={() => onchangeweek(1)}
			class="p-1 text-muted hover:text-text transition-colors"
		>
			<Icon name="chevron-right" />
		</button>
	</div>
	<div class="grid grid-cols-7 px-2 py-2">
		{#each weekDates as wd, i (wd.date)}
			{@const selected = wd.date === selectedDate}
			<button
				onclick={() => onselect(wd.date)}
				class="flex flex-col items-center gap-1 py-1.5 rounded-lg transition-colors {selected
					? 'bg-primary'
					: 'hover:bg-surface'}"
			>
				<span class="text-xs {selected ? 'text-white' : 'text-muted'}">{WEEKDAYS_SHORT[i]}</span>
				<span
					class="text-sm font-medium {selected
						? 'text-white'
						: wd.date === today
							? 'text-primary'
							: 'text-text'}"
				>
					{Number(wd.date.split('-')[2])}
				</span>
				<span
					class="w-1 h-1 rounded-full {wd.hasVisits
						? selected
							? 'bg-white'
							: 'bg-primary'
						: 'bg-transparent'}"
				></span>
			</button>
		{/each}
	</div>
</div>
