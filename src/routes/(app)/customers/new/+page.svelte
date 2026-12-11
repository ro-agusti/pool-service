<script lang="ts">
  import FormCard from '$lib/components/forms/FormCard.svelte'
  import CustomerFields from '$lib/components/forms/CustomerFields.svelte'
  import type { ActionData } from './$types'

  let { form }: { form: ActionData } = $props()
</script>

<div class="max-w-lg">
  <div class="mb-6">
    <a href="/customers" class="text-sm text-muted hover:text-text transition-colors">← Customers</a>
    <h1 class="text-2xl font-semibold text-text mt-2">New customer</h1>
  </div>

  <FormCard error={form?.error} submitLabel="Save customer" cancelHref="/customers">
    <CustomerFields values={form ?? {}} />
  </FormCard>
</div>
