<!-- On-screen invoice: business header, number/date/status, bill to, line items and total. -->
<script lang="ts">
	import { orgAddress, type InvoiceDocument } from '$lib/invoice';
	import { formatDate } from '$lib/utils/format';
	import XeroMark from './XeroMark.svelte';

	let { doc, xeroInvoiceId }: { doc: InvoiceDocument; xeroInvoiceId: string | null | undefined } =
		$props();

	const statusClass = $derived(
		doc.invoice?.status === 'paid'
			? 'bg-green-50 text-green-600 border-green-200'
			: doc.invoice?.status === 'overdue'
				? 'bg-red-50 text-red-500 border-red-200'
				: 'bg-amber-50 text-amber-600 border-amber-200'
	);
</script>

<div class="bg-card border border-border rounded-xl overflow-hidden mb-4">
	<div class="px-6 py-4 border-b border-border">
		<div class="flex items-start justify-between gap-4">
			<div class="flex-1">
				{#if doc.org?.logo_url}
					<img src={doc.org.logo_url} alt="Logo" class="h-10 object-contain mb-2" />
				{/if}
				<p class="text-base font-semibold text-text">{doc.org?.business_name ?? ''}</p>
				{#if doc.org?.abn}<p class="text-xs text-muted">ABN: {doc.org.abn}</p>{/if}
				{#if doc.org?.phone}<p class="text-xs text-muted">{doc.org.phone}</p>{/if}
				{#if doc.org?.email}<p class="text-xs text-muted">{doc.org.email}</p>{/if}
				{#if doc.org?.address}
					<p class="text-xs text-muted">{orgAddress(doc.org)}</p>
				{/if}
			</div>
			<div class="text-right flex-shrink-0">
				{#if doc.invoice?.invoice_number}
					<p class="text-base font-semibold text-text">#{doc.invoice.invoice_number}</p>
				{/if}
				<p class="text-xs text-muted mt-1">Date</p>
				<p class="text-sm font-medium text-text">{formatDate(doc.date, 'long')}</p>
				{#if doc.invoice}
					<span
						class="text-xs px-2 py-0.5 rounded-full border mt-1 inline-block capitalize {statusClass}"
					>
						{doc.invoice.status}
					</span>
				{/if}
				{#if xeroInvoiceId}
					<div class="flex items-center justify-end gap-1 mt-2">
						<XeroMark />
						<a
							href="https://go.xero.com/AccountsReceivable/View.aspx?InvoiceID={xeroInvoiceId}"
							rel="noopener noreferrer"
							class="text-xs text-[#0891B2] underline hover:text-[#13B5EA] transition-colors"
						>
							View in Xero →
						</a>
					</div>
				{/if}
			</div>
		</div>
	</div>

	<div class="px-6 py-3 border-b border-border bg-surface/50">
		<p class="text-xs text-muted mb-1">Bill to</p>
		<p class="text-sm font-medium text-text">{doc.customer?.name}</p>
		{#if doc.customer?.email}
			<p class="text-xs text-muted">{doc.customer.email}</p>
		{/if}
		{#if doc.property?.address}
			<p class="text-xs text-muted">
				{doc.property.address}{#if doc.property.suburb}, {doc.property.suburb}{/if}
			</p>
		{/if}
	</div>

	<div class="px-6 py-3">
		<div class="grid grid-cols-[1fr_auto_auto_auto] gap-x-4 gap-y-2">
			<span class="text-xs font-medium text-muted">Description</span>
			<span class="text-xs font-medium text-muted text-right">Qty</span>
			<span class="text-xs font-medium text-muted text-right">Unit price</span>
			<span class="text-xs font-medium text-muted text-right">Total</span>
			{#each doc.lines as line, idx (idx)}
				<span class="text-sm text-text">{line.name}</span>
				<span class="text-sm text-muted text-right">{line.qty} {line.unit}</span>
				<span class="text-sm text-muted text-right">${line.unit_price.toFixed(2)}</span>
				<span class="text-sm font-medium text-text text-right">${line.total.toFixed(2)}</span>
			{/each}
		</div>
	</div>

	<div class="px-6 py-4 border-t border-border bg-surface/50 flex items-center justify-between">
		<span class="text-sm font-medium text-text">Total</span>
		<span class="text-xl font-bold text-primary">${doc.total.toFixed(2)}</span>
	</div>
</div>
