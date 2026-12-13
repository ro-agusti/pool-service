<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { onMount } from 'svelte';
	import type { PageData } from './$types';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import { formatDate, formatTime, formatRecurrence } from '$lib/utils/format';
	import WaterAnalysisGrid from '$lib/components/checklist/WaterAnalysisGrid.svelte';
	import WaterTrendTable from '$lib/components/checklist/WaterTrendTable.svelte';
	import ChecklistSummary from '$lib/components/visits/ChecklistSummary.svelte';
	import PoolInfo from '$lib/components/visits/PoolInfo.svelte';
	import CustomerContact from '$lib/components/visits/CustomerContact.svelte';
	import InvoiceLink from '$lib/components/visits/InvoiceLink.svelte';
	import InProgressActions from '$lib/components/visits/InProgressActions.svelte';

	let { data }: { data: PageData } = $props();
	let { visit, checklist, lastVisit, visitHistory, productMap, hasChecklist, existingInvoice } =
		$derived(data);

	let fromRoute = $state(false);
	let fromCustomerResolved = $state<string | null>(null);

	onMount(() => {
		const from = data.fromRoute
			? 'route'
			: data.fromCustomer
				? `customer:${data.fromCustomer}`
				: null;
		if (from) sessionStorage.setItem(`visit_origin_${visit.id}`, from);
		const saved = sessionStorage.getItem(`visit_origin_${visit.id}`);
		if (saved === 'route') fromRoute = true;
		else if (saved?.startsWith('customer:')) fromCustomerResolved = saved.replace('customer:', '');
	});

	let backHref = $derived(
		fromRoute
			? '/route'
			: fromCustomerResolved
				? `/customers/${visit.properties?.customers?.id}/properties/${fromCustomerResolved}`
				: '/visits'
	);
	let backLabel = $derived(
		fromRoute ? '← Route' : fromCustomerResolved ? '← Property' : '← Visits'
	);

	// Trend: oldest → current, chronological
	let trendPoints = $derived(
		!checklist || !visitHistory
			? []
			: [
					...[...visitHistory].reverse().map((v) => ({
						date: v.scheduled_date,
						readings: v.visit_checklists?.[0] ?? null,
						isCurrent: false
					})),
					{ date: visit.scheduled_date, readings: checklist, isCurrent: true }
				]
	);
</script>

<div>
	<!-- Header -->
	<div class="mb-4">
		<div class="flex items-center gap-3 mb-2">
			<a href={backHref} class="text-sm text-muted hover:text-text transition-colors">{backLabel}</a
			>
		</div>
		<div class="flex items-start justify-between gap-3">
			<div class="min-w-0">
				<h1 class="text-xl font-semibold text-text">{visit.properties?.customers?.name ?? '—'}</h1>
				<p class="text-sm text-muted mt-0.5">
					{visit.properties?.address}{#if visit.properties?.suburb}, {visit.properties.suburb}{/if}
				</p>
				{#if visit.service_plans}
					<p class="text-xs text-primary mt-0.5">{formatRecurrence(visit.service_plans)}</p>
				{/if}
				{#if visit.scheduled_time}
					<p class="text-xs text-muted mt-0.5">{formatTime(visit.scheduled_time)}</p>
				{/if}
			</div>
			<StatusBadge status={visit.status} size="md" />
		</div>
	</div>

	{#if visit.status === 'completed' && checklist}
		<WaterAnalysisGrid readings={checklist} />
		<WaterTrendTable points={trendPoints} />
		<ChecklistSummary {checklist} {productMap} />

		<!-- Edit checklist (small) -->
		{#if !existingInvoice}
			<a
				href="/visits/{visit.id}/checklist{fromRoute ? '?from=route' : ''}"
				class="inline-flex items-center gap-1.5 text-xs text-muted border border-border rounded-lg px-3 py-1.5 hover:bg-surface transition-colors mb-4"
			>
				<Icon name="edit" size={11} />
				Edit checklist
			</a>
		{/if}

		<div class="border-t border-border mb-4"></div>
	{:else if visit.status === 'in_progress' || visit.status === 'completed'}
		{#if lastVisit}
			<a
				href="/visits/{lastVisit.id}/checklist/view"
				class="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 mb-4 hover:bg-blue-100 transition-colors"
			>
				<div>
					<p class="text-xs text-blue-500">Last visit</p>
					<p class="text-sm font-medium text-blue-700">
						{formatDate(lastVisit.scheduled_date, 'weekday')}
						{#if lastVisit.scheduled_time}· {formatTime(lastVisit.scheduled_time)}{/if}
					</p>
				</div>
				<Icon name="chevron-right" stroke="#3b82f6" />
			</a>
		{:else}
			<div class="bg-slate-50 border border-border rounded-xl px-4 py-3 mb-4">
				<p class="text-xs text-muted">No previous visits</p>
			</div>
		{/if}
	{/if}

	<PoolInfo property={visit.properties} equipment={visit.service_plans?.pool_equipment} />

	<CustomerContact
		phone={visit.properties?.customers?.phone}
		email={visit.properties?.customers?.email}
	/>

	<InvoiceLink
		visitId={visit.id}
		visitStatus={visit.status}
		{hasChecklist}
		invoice={existingInvoice}
	/>

	{#if visit.status === 'in_progress'}
		<InProgressActions visitId={visit.id} {hasChecklist} {fromRoute} />
	{/if}

	{#if fromRoute && (visit.status === 'in_progress' || visit.status === 'completed')}
		<a
			href="/route"
			class="flex items-center justify-center gap-2 w-full py-3 border border-border rounded-xl text-sm font-medium text-text hover:bg-surface transition-colors {visit.status ===
			'completed'
				? 'mt-2'
				: ''}"
		>
			<Icon name="chevron-left" />
			Back to route
		</a>
	{/if}
</div>
