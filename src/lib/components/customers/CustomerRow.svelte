<!-- A customer in the list: initial, name (with Xero mark if linked), email and phone. -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import XeroMark from '$lib/components/XeroMark.svelte';

	interface Props {
		customer: {
			id: string;
			name: string;
			email: string | null;
			phone: string | null;
			xero_contact_id: string | null;
		};
	}

	let { customer }: Props = $props();
</script>

<a
	href="/customers/{customer.id}"
	class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors"
>
	<div class="flex items-center gap-3">
		<div class="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
			<span class="text-primary text-sm font-medium">{customer.name.charAt(0).toUpperCase()}</span>
		</div>
		<div>
			<div class="flex items-center gap-1.5">
				<p class="text-sm font-medium text-text">{customer.name}</p>
				{#if customer.xero_contact_id}
					<XeroMark size="sm" title="Linked to Xero" />
				{/if}
			</div>
			<p class="text-xs text-muted">{customer.email ?? '—'}</p>
		</div>
	</div>
	<div class="flex items-center gap-2">
		{#if customer.phone}
			<span class="text-sm text-muted hidden md:block">{customer.phone}</span>
		{/if}
		<Icon name="chevron-right" class="text-muted" />
	</div>
</a>
