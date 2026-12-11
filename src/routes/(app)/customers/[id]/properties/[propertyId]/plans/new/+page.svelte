<script lang="ts">
  import FormCard from '$lib/components/forms/FormCard.svelte'
  import PlanFields from '$lib/components/forms/PlanFields.svelte'
  import { todayISO } from '$lib/utils/dates'
  import type { PageData, ActionData } from './$types'

  let { data, form }: { data: PageData; form: ActionData } = $props()
  let { property, customer, technicians } = $derived(data)
</script>

<div class="max-w-lg">
  <div class="mb-6">
    <a href="/customers/{customer?.id}/properties/{property?.id}" class="text-sm text-muted hover:text-text transition-colors">
      ← {property?.address}
    </a>
    <h1 class="text-2xl font-semibold text-text mt-2">New service plan</h1>
  </div>

  <FormCard
    error={form?.error}
    submitLabel="Create plan"
    savingLabel="Creating…"
    cancelHref="/customers/{customer?.id}/properties/{property?.id}"
  >
    <PlanFields {technicians} startDate={todayISO()} />
    <p class="text-xs text-muted">Visits will be automatically generated for the next 6 weeks.</p>
  </FormCard>
</div>
