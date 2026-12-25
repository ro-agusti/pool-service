<script lang="ts">
	import type { ActionData, PageData } from './$types';
	import { onMount } from 'svelte';
	import type { InvoiceDocument } from '$lib/invoice';
	import { formatDate } from '$lib/utils/format';
	import Icon from '$lib/components/Icon.svelte';
	import InvoiceActions from '$lib/components/invoice/InvoiceActions.svelte';
	import InvoicePreview from '$lib/components/invoice/InvoicePreview.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let { visit, orgSettings, invoice, lines, total, fromCustomer, xeroConnected } = $derived(data);

	let xeroSuccess = $state(false);
	onMount(() => {
		xeroSuccess = new URLSearchParams(window.location.search).get('xeroSuccess') === '1';
	});

	let doc = $derived<InvoiceDocument>({
		org: orgSettings ?? null,
		invoice,
		customer: visit.properties?.customers ?? null,
		property: visit.properties,
		date: visit.scheduled_date,
		lines,
		total
	});
</script>

<div>
	<div class="mb-6">
		<a
			href={fromCustomer ? `/customers/${fromCustomer}` : `/visits/${visit.id}`}
			class="text-sm text-muted hover:text-text transition-colors"
		>
			← {fromCustomer ? 'Customer' : 'Visit'}
		</a>
		<div class="flex items-baseline gap-3 mt-2">
			<h1 class="text-xl font-semibold text-text">Invoice</h1>
			{#if invoice?.invoice_number}
				<span class="text-sm text-muted">#{invoice.invoice_number}</span>
			{/if}
		</div>
		<p class="text-sm text-muted">
			{visit.properties?.customers?.name} · {formatDate(visit.scheduled_date, 'long')}
		</p>
	</div>

	{#if xeroSuccess}
		<div
			class="mb-4 flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700"
		>
			<Icon name="check" />
			Invoice synced to Xero successfully.
		</div>
	{/if}

	{#if form?.xeroError || form?.error}
		<div
			class="mb-4 flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
		>
			<Icon name="alert-circle" />
			{form.xeroError ?? form.error}
		</div>
	{/if}

	{#if lines.length === 0}
		<div class="bg-card border border-border rounded-xl p-8 text-center mb-6">
			<p class="text-sm font-medium text-text mb-1">No items found</p>
			<p class="text-xs text-muted">
				Complete the checklist first to generate an invoice with services and chemicals.
			</p>
			<a
				href="/visits/{visit.id}/checklist"
				class="inline-block mt-4 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
			>
				Go to checklist
			</a>
		</div>
	{:else}
		<InvoicePreview {doc} xeroInvoiceId={invoice?.xero_invoice_id} />
		<InvoiceActions {doc} {invoice} {xeroConnected} {fromCustomer} />
	{/if}
</div>
