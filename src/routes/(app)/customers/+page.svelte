<script lang="ts">
	import { goto } from '$app/navigation';
	import type { ActionData, PageData } from './$types';
	import { page } from '$app/state';
	import Icon from '$lib/components/Icon.svelte';
	import CustomerRow from '$lib/components/customers/CustomerRow.svelte';
	import XeroImportBanner from '$lib/components/customers/XeroImportBanner.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let isAdmin = $derived(page.data.user?.role === 'admin');

	// Initial value only; the input owns it afterwards.
	// svelte-ignore state_referenced_locally
	let search = $state(data.search);
	let debounce: ReturnType<typeof setTimeout>;

	let bannerDismissed = $state(false);
	let showXeroBanner = $derived(
		isAdmin && !bannerDismissed && !form?.imported && data.newXeroContacts.length > 0
	);

	function onSearch(e: Event) {
		search = (e.target as HTMLInputElement).value;
		clearTimeout(debounce);
		debounce = setTimeout(() => {
			goto(`?search=${encodeURIComponent(search)}`, { keepFocus: true, replaceState: true });
		}, 300);
	}
</script>

<div>
	<div class="flex items-center justify-between mb-6">
		<div>
			<h1 class="text-2xl font-semibold text-text">Customers</h1>
			<p class="text-sm text-muted">{data.customers.length} total</p>
		</div>
		{#if isAdmin}
			<div class="flex items-center gap-2">
				<a
					href="/customers/map"
					class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
					title="Properties map"
					aria-label="Properties map"
				>
					<Icon name="map" />
				</a>
				<a
					href="/customers/new"
					class="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
				>
					+ New customer
				</a>
			</div>
		{/if}
	</div>

	{#if showXeroBanner}
		<XeroImportBanner contacts={data.newXeroContacts} ondismiss={() => (bannerDismissed = true)} />
	{/if}

	{#if form?.imported}
		<div
			class="mb-4 flex items-center gap-2 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700"
		>
			<Icon name="check" />
			{form.imported}
			{form.imported === 1 ? 'contact' : 'contacts'} imported successfully.
		</div>
	{/if}

	<div class="mb-4">
		<input
			type="search"
			aria-label="Search customers"
			placeholder="Search customers..."
			value={search}
			oninput={onSearch}
			class="w-full md:w-80 px-3 py-2 rounded-lg border border-border bg-white text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
		/>
	</div>

	{#if data.customers.length === 0}
		<div class="text-center py-16 text-muted">
			<p class="text-lg mb-1">No customers yet</p>
			<p class="text-sm">Add your first customer to get started</p>
		</div>
	{:else}
		<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
			{#each data.customers as customer (customer.id)}
				<CustomerRow {customer} />
			{/each}
		</div>
	{/if}
</div>
