<!-- A customer's invoices, grouped into Pending (incl. overdue) and Paid. -->
<script lang="ts">
	import InvoiceStatusBadge from '$lib/components/InvoiceStatusBadge.svelte';
	import { formatDate } from '$lib/utils/format';

	interface Props {
		invoices: {
			id: string;
			status: string | null;
			invoice_number: string | number | null;
			visits: {
				id: string;
				scheduled_date: string | null;
				properties: { address: string | null } | null;
			} | null;
		}[];
		customerId: string;
	}

	let { invoices, customerId }: Props = $props();

	const groups = $derived(
		[
			{
				title: 'Pending',
				items: invoices.filter((i) => i.status === 'pending' || i.status === 'overdue')
			},
			{ title: 'Paid', items: invoices.filter((i) => i.status === 'paid') }
		].filter((g) => g.items.length > 0)
	);
</script>

{#if invoices.length > 0}
	<div class="mt-8">
		<h2 class="text-lg font-medium text-text mb-3">Invoices</h2>
		{#each groups as group (group.title)}
			<p class="text-xs font-medium text-muted uppercase tracking-wider mb-2">{group.title}</p>
			<div
				class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border mb-4"
			>
				{#each group.items as inv (inv.id)}
					<a
						href="/visits/{inv.visits?.id ?? ''}/invoice?from=customer&customerId={customerId}"
						class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors"
					>
						<div>
							<p class="text-sm font-medium text-text">
								{inv.visits?.properties?.address ?? '—'}
								{#if inv.invoice_number}
									<span class="text-muted font-normal">#{inv.invoice_number}</span>
								{/if}
							</p>
							<p class="text-xs text-muted">
								{inv.visits?.scheduled_date ? formatDate(inv.visits.scheduled_date, 'medium') : ''}
							</p>
						</div>
						<InvoiceStatusBadge status={inv.status} />
					</a>
				{/each}
			</div>
		{/each}
	</div>
{/if}
