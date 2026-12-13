<!--
	"Trend — last N visits": readings per parameter across visits with trend alerts. The current
	visit's column is highlighted as "Today". Renders nothing with fewer than 2 points.
-->
<script lang="ts">
	import { WATER_PARAMS, trendAlerts, waterStatus, type WaterReadings } from '$lib/water';
	import { formatDate } from '$lib/utils/format';
	import TrendAlerts from './TrendAlerts.svelte';

	interface Props {
		/** Oldest → newest. */
		points: { date: string; readings: WaterReadings | null; isCurrent: boolean }[];
	}

	let { points }: Props = $props();

	const alerts = $derived(trendAlerts(points.map((p) => p.readings)));
</script>

{#if points.length >= 2}
	<p class="text-xs font-medium text-muted uppercase tracking-wider mb-2">
		Trend — last {points.length} visits
	</p>
	<div class="bg-card border border-border rounded-xl overflow-hidden mb-4">
		<TrendAlerts {alerts} class="px-4 pt-3" />

		<div class="overflow-x-auto">
			<table class="w-full text-sm" style="min-width: 260px;">
				<thead>
					<tr class="border-b border-border">
						<th class="text-left px-4 py-2.5 text-xs font-medium text-muted"></th>
						{#each points as p, idx (idx)}
							<th
								class="text-right px-3 py-2.5 text-xs font-medium {p.isCurrent
									? 'text-primary'
									: 'text-muted'} whitespace-nowrap"
							>
								{p.isCurrent ? 'Today' : formatDate(p.date)}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody class="divide-y divide-border">
					{#each WATER_PARAMS as param (param.key)}
						{#if points.some((p) => p.readings?.[param.key] != null)}
							<tr>
								<td class="px-4 py-2.5 text-xs text-muted whitespace-nowrap">{param.shortLabel}</td>
								{#each points as p, idx (idx)}
									{@const val = p.readings?.[param.key] ?? null}
									{@const status = waterStatus(val, param)}
									<td class="px-3 py-2.5 text-right whitespace-nowrap">
										{#if val != null}
											<span
												class="text-xs font-medium {status === 'ok'
													? p.isCurrent
														? 'text-green-600'
														: 'text-green-500'
													: status === 'high'
														? 'text-red-500'
														: 'text-amber-500'}"
											>
												{val}
											</span>
											{#if status === 'high'}
												<span class="text-red-400 text-[10px] ml-0.5">↑</span>
											{:else if status === 'low'}
												<span class="text-amber-400 text-[10px] ml-0.5">↓</span>
											{/if}
										{:else}
											<span class="text-muted text-xs">—</span>
										{/if}
									</td>
								{/each}
							</tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	</div>
{/if}
