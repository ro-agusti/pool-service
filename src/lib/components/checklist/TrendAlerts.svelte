<!-- "pH elevated for 3 consecutive visits" pills. Renders nothing when there are no alerts. -->
<script lang="ts">
	import type { TrendAlert } from '$lib/water';

	let { alerts, class: className = '' }: { alerts: TrendAlert[]; class?: string } = $props();
</script>

{#if alerts.length > 0}
	<div class="space-y-1.5 {className}">
		{#each alerts as alert (alert.param.key)}
			<div
				class="flex items-center gap-2 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 text-xs text-amber-700"
			>
				<span class="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0"></span>
				{alert.param.label}
				{alert.direction === 'high' ? 'elevated' : 'low'} for {alert.count} consecutive visits
			</div>
		{/each}
	</div>
{/if}
