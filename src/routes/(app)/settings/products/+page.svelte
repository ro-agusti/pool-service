<script lang="ts">
	import type { ActionData, PageData } from './$types';
	import FormError from '$lib/components/FormError.svelte';
	import NewProductForm from '$lib/components/products/NewProductForm.svelte';
	import ProductList from '$lib/components/products/ProductList.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let { products } = $derived(data);

	let showForm = $state(false);
	let editingId = $state<string | null>(null);

	let services = $derived(products.filter((p) => !p.is_chemical));
	let chemicals = $derived(products.filter((p) => p.is_chemical));

	// All IDs in current display order (services first, then chemicals)
	let allIds = $derived([...services, ...chemicals].map((p) => p.id).join(','));
</script>

<div>
	<FormError message={form?.error} />

	<div class="flex items-center justify-between mb-6">
		<div>
			<a href="/settings" class="text-sm text-muted hover:text-text transition-colors">← Settings</a
			>
			<h1 class="text-xl font-semibold text-text mt-1">Products & Pricing</h1>
			<p class="text-sm text-muted">Set prices for services and chemicals used in invoices</p>
		</div>
		{#if !showForm && !editingId}
			<button
				onclick={() => (showForm = true)}
				class="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
			>
				+ Add product
			</button>
		{/if}
	</div>

	{#if showForm}
		<NewProductForm onclose={() => (showForm = false)} />
	{/if}

	<ProductList
		title="Services"
		emptyText="No services yet — add General clean, SpinDisk water test, etc."
		products={services}
		{allIds}
		bind:editingId
		class="mb-6"
	/>

	<ProductList
		title="Chemicals"
		emptyText="No chemicals yet — add Salt, Liquid chlorine, Buffer, etc."
		products={chemicals}
		{allIds}
		bind:editingId
	/>
</div>
