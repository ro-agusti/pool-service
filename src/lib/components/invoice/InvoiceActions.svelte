<!--
	Invoice actions: "Save invoice" before one exists; afterwards Download PDF, Send by email,
	Sync to Xero and Mark as paid. Posts to `?/create`, `?/syncXero` and `?/markPaid`.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import Spinner from '$lib/components/Spinner.svelte';
	import { downloadInvoicePdf, invoiceMailto, type InvoiceDocument } from '$lib/invoice';
	import XeroMark from '$lib/components/XeroMark.svelte';

	interface Props {
		doc: InvoiceDocument;
		/** The saved invoice, or null before "Save invoice". */
		invoice: { status: string | null; xero_invoice_id: string | null } | null;
		xeroConnected: boolean;
		/** Customer id to return to, kept across actions. */
		fromCustomer: string | null | undefined;
	}

	let { doc, invoice, xeroConnected, fromCustomer }: Props = $props();

	let generating = $state(false);
	let syncing = $state(false);

	async function downloadPdf() {
		generating = true;
		try {
			await downloadInvoicePdf(doc);
		} finally {
			generating = false;
		}
	}

	const buttonClass =
		'w-full flex items-center justify-center gap-2 py-3 text-sm font-medium rounded-xl transition-colors disabled:opacity-50';
</script>

{#snippet fromCustomerField()}
	{#if fromCustomer}
		<input type="hidden" name="fromCustomer" value={fromCustomer} />
	{/if}
{/snippet}

{#if !invoice}
	<form method="POST" action="?/create" use:enhance class="mb-3">
		{@render fromCustomerField()}
		<button type="submit" class="{buttonClass} bg-primary text-white hover:bg-primary-dark">
			Save invoice
		</button>
	</form>
{:else}
	<div class="space-y-3">
		<button
			onclick={downloadPdf}
			disabled={generating}
			class="{buttonClass} bg-primary text-white hover:bg-primary-dark"
		>
			{#if generating}
				<Spinner />
				Generating…
			{:else}
				<Icon name="download" />
				Download PDF
			{/if}
		</button>

		{#if doc.customer?.email}
			<a
				href={invoiceMailto(doc)}
				rel="noopener"
				class="{buttonClass} border border-border text-text hover:bg-surface"
			>
				<Icon name="mail" />
				Send by email
			</a>
		{/if}

		{#if xeroConnected && !invoice.xero_invoice_id}
			<form
				method="POST"
				action="?/syncXero"
				use:enhance={() => {
					syncing = true;
					return async ({ update }) => {
						await update();
						syncing = false;
					};
				}}
			>
				{@render fromCustomerField()}
				<button
					type="submit"
					disabled={syncing}
					class="{buttonClass} border border-[#13B5EA] text-[#0891B2] bg-sky-50 hover:bg-sky-100"
				>
					{#if syncing}
						<Spinner />
						Syncing…
					{:else}
						<XeroMark />
						Sync to Xero
					{/if}
				</button>
			</form>
		{/if}

		{#if invoice.status === 'pending'}
			<form method="POST" action="?/markPaid" use:enhance>
				{@render fromCustomerField()}
				<button
					type="submit"
					class="{buttonClass} border border-green-200 text-green-600 bg-green-50 hover:bg-green-100"
				>
					Mark as paid
				</button>
				{#if invoice.xero_invoice_id}
					<p class="text-xs text-muted mt-1">Only updates ClearWave: record the payment in Xero.</p>
				{/if}
			</form>
		{/if}
	</div>
{/if}
