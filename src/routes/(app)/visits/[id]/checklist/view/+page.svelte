<script lang="ts">
	import type { PageData } from './$types';
	import { formatTime } from '$lib/utils/format';
	import { WATER_PARAMS, WATER_STATUS_STYLE, waterStatus } from '$lib/water';

	let { data }: { data: PageData } = $props();
	let { visit, checklist, productMap } = $derived(data);

	function formatDate(dateStr: string): string {
		return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-AU', {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric'
		});
	}
</script>

<div>
	<!-- Header -->
	<div class="mb-6">
		<button
			onclick={() => history.back()}
			class="text-sm text-muted hover:text-text transition-colors">← Back</button
		>
		<h1 class="text-xl font-semibold text-text mt-2">Last visit checklist</h1>
		<p class="text-sm text-muted">
			{formatDate(visit.scheduled_date)}{#if visit.scheduled_time}
				· {formatTime(visit.scheduled_time)}{/if}
		</p>
	</div>

	{#if !checklist}
		<div class="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
			No checklist was recorded for this visit
		</div>
	{:else}
		<div class="space-y-3">
			<!-- Tasks completed -->
			{#if checklist.tasks_completed?.length}
				<div class="bg-card border border-border rounded-xl overflow-hidden">
					<p class="text-sm font-medium text-text px-4 py-3 border-b border-border">
						Tasks completed
					</p>
					<div class="divide-y divide-border">
						{#each checklist.tasks_completed as taskId (taskId)}
							<div class="px-4 py-3 flex items-center gap-3">
								<span class="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0"></span>
								<span class="text-sm text-text">{productMap?.[taskId] ?? taskId}</span>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Water test -->
			<div class="bg-card border border-border rounded-xl overflow-hidden">
				<p class="text-sm font-medium text-text px-4 py-3 border-b border-border">Water test</p>
				<div class="divide-y divide-border">
					{#each WATER_PARAMS as param (param.key)}
						{@const val = checklist[param.key]}
						{@const status = waterStatus(val, param)}
						{#if val != null}
							<div class="px-4 py-3 flex items-center justify-between">
								<span class="text-sm text-muted">{param.label}</span>
								<div class="flex items-center gap-2">
									<span class="text-sm font-medium text-text"
										>{val}{param.unit ? ' ' + param.unit : ''}</span
									>
									{#if status !== 'empty'}
										<span
											class="text-xs px-2 py-0.5 rounded-full {WATER_STATUS_STYLE[status].badge}"
										>
											{WATER_STATUS_STYLE[status].text}
										</span>
									{/if}
								</div>
							</div>
						{/if}
					{/each}
				</div>
			</div>

			<!-- Chemicals -->
			{#if checklist.chemicals_added?.length}
				<div class="bg-card border border-border rounded-xl overflow-hidden">
					<p class="text-sm font-medium text-text px-4 py-3 border-b border-border">
						Chemicals added
					</p>
					<div class="divide-y divide-border">
						{#each checklist.chemicals_added as chem, idx (idx)}
							<div class="px-4 py-3 flex items-center justify-between">
								<span class="text-sm text-text">{chem.name}</span>
								<span class="text-sm text-muted">{chem.amount} {chem.unit}</span>
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Photos -->
			{#if checklist.photos?.length}
				<div class="bg-card border border-border rounded-xl p-4">
					<p class="text-sm font-medium text-text mb-3">Photos</p>
					<div class="grid grid-cols-3 gap-2">
						{#each checklist.photos as url, idx (idx)}
							<a href={url} target="_blank" class="aspect-square">
								<img src={url} alt="Visit photo" class="w-full h-full object-cover rounded-lg" />
							</a>
						{/each}
					</div>
				</div>
			{/if}

			<!-- Notes -->
			{#if checklist.notes}
				<div class="bg-card border border-border rounded-xl p-4">
					<p class="text-sm font-medium text-text mb-1">Notes</p>
					<p class="text-sm text-muted">{checklist.notes}</p>
				</div>
			{/if}
		</div>
	{/if}
</div>
