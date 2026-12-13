<!--
	Water-test inputs (one per parameter, submitted by name) with status badge and dosing
	recommendation. Ticking "Applied" on a recommendation calls `onapply` so the page can add
	the dose to the chemicals.
-->
<script lang="ts">
	import type { WaterParamKey } from '$lib/database';
	import { toggled } from '$lib/utils/sets';
	import {
		WATER_PARAMS,
		WATER_STATUS_STYLE,
		dosingRecommendation,
		parseReading,
		waterStatus
	} from '$lib/water';

	interface Props {
		/** Input text per parameter. */
		values: Record<WaterParamKey, string>;
		volumeLitres: number | null;
		/** Where to set the pool volume when it's missing. */
		editVolumeHref: string;
		/** Show the "Applied" checkboxes (only when creating the checklist). */
		canMarkApplied: boolean;
		onapply: (key: WaterParamKey) => void;
	}

	let {
		values = $bindable(),
		volumeLitres,
		editVolumeHref,
		canMarkApplied,
		onapply
	}: Props = $props();

	let applied = $state<Set<WaterParamKey>>(new Set());

	function toggleApplied(key: WaterParamKey) {
		const checking = !applied.has(key);
		applied = toggled(applied, key);
		if (checking) onapply(key);
	}
</script>

<div class="bg-card border border-border rounded-xl overflow-hidden">
	<div class="px-4 py-3 border-b border-border">
		<p class="text-sm font-medium text-text">Water test</p>
		<p class="text-xs text-muted mt-0.5">
			Ideal range shown — recommendations appear automatically
		</p>
		{#if !volumeLitres}
			<div
				class="mt-2 flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2"
			>
				<span>⚠️</span>
				<span
					>Pool volume not set — dosing estimates will be inaccurate.
					<a href={editVolumeHref} class="underline font-medium">Add volume →</a>
				</span>
			</div>
		{/if}
	</div>
	<div class="px-4 pb-4 pt-3 space-y-3">
		{#each WATER_PARAMS as param (param.key)}
			{@const value = parseReading(values[param.key])}
			{@const status = waterStatus(value, param)}
			{@const style = WATER_STATUS_STYLE[status]}
			{@const rec = value == null ? null : dosingRecommendation(param, value, volumeLitres)}
			{@const tone = status === 'low' ? 'amber' : 'red'}

			<div class="rounded-xl border transition-colors {style.bg} overflow-hidden">
				<div class="flex items-center gap-3 px-3 py-2.5">
					<div class="flex-1 min-w-0">
						<p class="text-xs font-medium text-text">{param.label}</p>
						<p class="text-xs text-muted">
							{param.min}–{param.max}{param.unit ? ' ' + param.unit : ''}
						</p>
					</div>
					<input
						name={param.key}
						type="number"
						step={param.step}
						bind:value={values[param.key]}
						placeholder={String(param.ideal)}
						class="w-28 px-3 py-1.5 rounded-lg border border-border bg-white text-text text-sm text-right focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
					/>
					<span class="text-xs text-muted w-8 text-left">{param.unit}</span>
					{#if status !== 'empty'}
						<span
							class="text-xs px-2 py-0.5 rounded-full font-medium w-10 text-center flex-shrink-0 {style.badge}"
							>{style.text}</span
						>
					{:else}
						<span class="w-10 flex-shrink-0"></span>
					{/if}
				</div>

				{#if rec}
					<div
						class="border-t {tone === 'amber'
							? 'border-amber-200 bg-amber-50/60'
							: 'border-red-200 bg-red-50/60'} px-3 py-2 flex items-start justify-between gap-3"
					>
						<div class="flex-1 min-w-0">
							<p class="text-xs font-medium {tone === 'amber' ? 'text-amber-700' : 'text-red-700'}">
								{rec.action}
							</p>
							<p
								class="text-xs font-bold {tone === 'amber'
									? 'text-amber-800'
									: 'text-red-800'} mt-0.5"
							>
								{rec.amount}
							</p>
						</div>
						{#if canMarkApplied}
							<label class="flex items-center gap-1.5 flex-shrink-0 cursor-pointer mt-0.5">
								<input
									type="checkbox"
									checked={applied.has(param.key)}
									onchange={() => toggleApplied(param.key)}
									class="w-4 h-4 rounded border-border text-primary focus:ring-primary"
								/>
								<span class="text-xs {tone === 'amber' ? 'text-amber-700' : 'text-red-700'}"
									>Applied</span
								>
							</label>
						{/if}
					</div>
				{/if}
			</div>
		{/each}
	</div>
</div>
