<script lang="ts">
	import { enhance } from '$app/forms';
	import { onMount } from 'svelte';
	import type { ActionData, PageData } from './$types';
	import type { WaterParamKey } from '$lib/database';
	import {
		WATER_PARAMS,
		addRecommendedDose,
		chemLinesTotal,
		parseReading,
		type ChemLine
	} from '$lib/water';
	import ReadingsHistory from '$lib/components/checklist/ReadingsHistory.svelte';
	import TasksChecklist from '$lib/components/checklist/TasksChecklist.svelte';
	import WaterTest from '$lib/components/checklist/WaterTest.svelte';
	import ChemicalsAdded from '$lib/components/checklist/ChemicalsAdded.svelte';
	import PhotoUploader from '$lib/components/checklist/PhotoUploader.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let {
		visit,
		checklist,
		visitHistory,
		fromRoute: fr,
		services,
		chemicals: chemicalProducts
	} = $derived(data);

	let fromRoute = $state(false);
	let loading = $state(false);
	let tasksChecked = $state<Set<string>>(new Set());
	let chemLines = $state<ChemLine[]>([]);

	let values = $state(
		Object.fromEntries(
			WATER_PARAMS.map((p) => [p.key, String(checklist?.[p.key] ?? '')])
		) as Record<WaterParamKey, string>
	);

	onMount(() => {
		fromRoute = fr || sessionStorage.getItem(`visit_origin_${visit.id}`) === 'route';
		if (fr) sessionStorage.setItem(`visit_origin_${visit.id}`, 'route');

		if (checklist?.tasks_completed?.length) {
			tasksChecked = new Set(checklist.tasks_completed);
		}

		// Every catalog chemical gets a line (prefilled if saved), then saved custom chemicals.
		const saved = checklist?.chemicals_added ?? [];
		const savedById = new Map(saved.map((c) => [c.product_id, c]));
		chemLines = [
			...chemicalProducts.map((p) => {
				const s = savedById.get(p.id);
				return {
					product_id: p.id,
					name: p.name,
					unit: p.unit,
					unit_price: p.unit_price,
					amount: s ? String(s.amount) : ''
				};
			}),
			...saved
				.filter((c) => !c.product_id)
				.map((c) => ({
					product_id: '',
					name: c.name,
					unit: c.unit,
					unit_price: c.unit_price ?? 0,
					amount: String(c.amount)
				}))
		];
	});

	let volumeLitres = $derived(visit.properties?.pool_volume_litres ?? null);

	let historyPoints = $derived(
		(visitHistory ?? []).map((v) => ({
			date: v.scheduled_date,
			readings: v.visit_checklists?.[0] ?? null
		}))
	);

	let grandTotal = $derived(
		services.filter((s) => tasksChecked.has(s.id)).reduce((sum, s) => sum + s.unit_price, 0) +
			chemLinesTotal(chemLines)
	);

	function applyRecommendation(key: WaterParamKey) {
		const param = WATER_PARAMS.find((p) => p.key === key);
		const value = parseReading(values[key]);
		if (!param || value == null) return;
		chemLines = addRecommendedDose(chemLines, param, value, volumeLitres);
	}
</script>

<div>
	<div class="mb-6">
		<a
			href="/visits/{visit.id}{fromRoute ? '?from=route' : ''}"
			class="text-sm text-muted hover:text-text transition-colors">← Visit</a
		>
		<h1 class="text-xl font-semibold text-text mt-2">
			{checklist ? 'Edit checklist' : 'Checklist'}
		</h1>
		<p class="text-sm text-muted">
			{visit.properties?.customers?.name} · {visit.properties?.address}
		</p>
		{#if volumeLitres}
			<p class="text-xs text-muted mt-0.5">
				{volumeLitres.toLocaleString()} L · {visit.properties?.pool_type ?? ''}
			</p>
		{/if}
	</div>

	<form
		method="POST"
		action="?/save{fromRoute ? '&from=route' : ''}"
		novalidate
		use:enhance={() => {
			loading = true;
			return async ({ update }) => {
				await update();
				loading = false;
			};
		}}
	>
		<div class="space-y-3">
			<ReadingsHistory points={historyPoints} />

			<TasksChecklist {services} bind:checked={tasksChecked} />

			<WaterTest
				bind:values
				{volumeLitres}
				editVolumeHref="/customers/{visit.properties
					?.customer_id}/properties/{visit.property_id}/edit"
				canMarkApplied={!checklist}
				onapply={applyRecommendation}
			/>

			<ChemicalsAdded bind:lines={chemLines} />

			<PhotoUploader visitId={visit.id} initialPhotos={checklist?.photos ?? []} />

			<!-- Notes -->
			<div class="bg-card border border-border rounded-xl p-4">
				<label for="notes" class="block text-sm font-medium text-text mb-2">Notes</label>
				<textarea
					id="notes"
					name="notes"
					rows="3"
					placeholder="Any observations, issues, recommendations..."
					class="w-full px-3 py-2 rounded-lg border border-border bg-white text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
					>{checklist?.notes ?? ''}</textarea
				>
			</div>

			{#if grandTotal > 0}
				<div
					class="bg-primary/5 border border-primary/20 rounded-xl px-4 py-3 flex items-center justify-between"
				>
					<span class="text-sm font-medium text-text">Total</span>
					<span class="text-lg font-bold text-primary">${grandTotal.toFixed(2)}</span>
				</div>
			{/if}

			{#if form?.error}
				<p class="text-sm text-danger" role="alert">{form.error}</p>
			{/if}

			<button
				type="submit"
				disabled={loading}
				class="w-full py-3 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50"
			>
				{loading ? 'Saving…' : checklist ? 'Update checklist' : 'Save checklist'}
			</button>
		</div>
	</form>
</div>
