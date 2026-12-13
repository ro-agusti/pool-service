<!-- "Next visit" card of a property: date, time and status, or "No upcoming visits". -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { formatDate, formatTime } from '$lib/utils/format';

	interface Props {
		visit: { scheduled_date: string; scheduled_time: string | null; status: string } | null;
	}

	let { visit }: Props = $props();
</script>

<div
	class="bg-card border border-border rounded-xl px-4 py-3 mb-6 flex items-center justify-between"
>
	<div class="flex items-center gap-3">
		<div class="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
			<Icon name="calendar" stroke="#0EA5E9" />
		</div>
		<div>
			<p class="text-xs text-muted">Next visit</p>
			{#if visit}
				<p class="text-sm font-medium text-text">
					{formatDate(visit.scheduled_date, 'weekday')}
					{#if visit.scheduled_time}· {formatTime(visit.scheduled_time)}{/if}
				</p>
			{:else}
				<p class="text-sm text-muted">No upcoming visits</p>
			{/if}
		</div>
	</div>
	{#if visit}
		<span class="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-primary capitalize">
			{visit.status}
		</span>
	{/if}
</div>
