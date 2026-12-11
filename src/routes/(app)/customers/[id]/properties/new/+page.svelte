<script lang="ts">
  import FormCard from '$lib/components/forms/FormCard.svelte'
  import PropertyFields from '$lib/components/forms/PropertyFields.svelte'
  import type { PageData, ActionData } from './$types'

  let { data, form }: { data: PageData; form: ActionData } = $props()
  let { customer } = $derived(data)
</script>

<div class="max-w-lg">
  <div class="mb-6">
    <a href="/customers/{customer?.id}" class="text-sm text-muted hover:text-text transition-colors">← {customer?.name}</a>
    <h1 class="text-2xl font-semibold text-text mt-2">New property</h1>
  </div>

  <FormCard error={form?.error} submitLabel="Save property" cancelHref="/customers/{customer?.id}">
    <PropertyFields values={form ?? {}} hint="Coordinates will be auto-detected from the address" />
  </FormCard>
</div>
