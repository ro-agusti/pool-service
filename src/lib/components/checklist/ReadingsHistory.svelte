<!-- "Previous readings": water-test values of the last visits, with trend alerts. -->
<script lang="ts">
	import { WATER_PARAMS, trendAlerts, waterStatus, type WaterReadings } from '$lib/water';
	import TrendAlerts from './TrendAlerts.svelte';

	interface Props {
		/** Oldest → newest. */
		points: { date: string; readings: WaterReadings | null }[];
	}

	let { points }: Props = $props();

	const alerts = $derived(trendAlerts(points.map((p) => p.readings)));

	function formatDateShort(dateStr: string): string {
		return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-AU', {
			day: 'numeric',
			month: 'short'
		});
	}

	const valueColor = { ok: 'text-green-600', high: 'text-red-500', low: 'text-amber-500' };
</script>

{#if points.length > 0}
	<div class="rounded-xl overflow-hidden bg-amber-50 border border-amber-400">
		<div class="px-4 py-3 border-b border-border">
			<p class="text-sm font-medium text-text">Previous readings</p>
			<p class="text-xs text-muted mt-0.5">
				Last {points.length} visit{points.length > 1 ? 's' : ''}
			</p>
		</div>
		<div class="px-4 py-3">
			<TrendAlerts {alerts} class="mb-3" />
			<div class="overflow-x-auto">
				<table class="w-full text-sm" style="min-width: 200px;">
					<thead>
						<tr class="border-b border-border">
							<th class="text-left py-2 text-xs font-medium text-muted pr-4"></th>
							{#each points as p, idx (idx)}
								<th class="text-right py-2 px-2 text-xs font-medium text-muted whitespace-nowrap">
									{formatDateShort(p.date)}
								</th>
							{/each}
						</tr>
					</thead>
					<tbody class="divide-y divide-border">
						{#each WATER_PARAMS as param (param.key)}
							{#if points.some((p) => p.readings?.[param.key] != null)}
								<tr>
									<td class="py-2 text-xs text-muted pr-4 whitespace-nowrap">{param.label}</td>
									{#each points as p, idx (idx)}
										{@const val = p.readings?.[param.key] ?? null}
										{@const st = waterStatus(val, param)}
										<td class="py-2 px-2 text-right whitespace-nowrap">
											{#if val != null && st !== 'empty'}
												<span class="text-xs font-medium {valueColor[st]}">{val}</span>
												{#if st === 'high'}
													<span class="text-red-400 text-[10px] ml-0.5">↑</span>
												{:else if st === 'low'}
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
	</div>
{/if}
