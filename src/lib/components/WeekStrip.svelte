<!--
	Mon → Sun day picker with week navigation and a dot on days that have visits. Days are
	buttons (`onselect`) or links (`hrefFor`).
-->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { WEEKDAYS_SHORT } from '$lib/constants';
	import { formatDate } from '$lib/utils/format';

	interface Props {
		weekDates: { date: string; hasVisits: boolean }[];
		selectedDate: string;
		today: string;
		/** Called when a day is picked (ignored when `hrefFor` is set). */
		onselect?: (date: string) => void;
		/** Render days as links instead of buttons. */
		hrefFor?: (date: string) => string;
		/** -1 = previous week, 1 = next week. */
		onchangeweek: (offset: number) => void;
		class?: string;
	}

	let {
		weekDates,
		selectedDate,
		today,
		onselect,
		hrefFor,
		onchangeweek,
		class: className = 'mb-6'
	}: Props = $props();
</script>

{#snippet day(wd: { date: string; hasVisits: boolean }, i: number, selected: boolean)}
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
{/snippet}

<div class="bg-card border border-border rounded-xl overflow-hidden {className}">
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
			{@const cls = `flex flex-col items-center gap-1 py-1.5 rounded-lg transition-colors ${selected ? 'bg-primary' : 'hover:bg-surface'}`}
			{#if hrefFor}
				<a href={hrefFor(wd.date)} class={cls}>{@render day(wd, i, selected)}</a>
			{:else}
				<button onclick={() => onselect?.(wd.date)} class={cls}
					>{@render day(wd, i, selected)}</button
				>
			{/if}
		{/each}
	</div>
</div>
