<script lang="ts">
  import FormCard from '$lib/components/forms/FormCard.svelte'
  import PlanFields from '$lib/components/forms/PlanFields.svelte'
  import type { PageData, ActionData } from './$types'

  let { data, form }: { data: PageData; form: ActionData } = $props()
  let { plan, property, customer, technicians } = $derived(data)
  let active = $state(data.plan.active)
</script>

<div class="max-w-lg">
  <div class="mb-6">
    <a href="/customers/{customer?.id}/properties/{property?.id}" class="text-sm text-muted hover:text-text transition-colors">
      ← {property?.address}
    </a>
    <h1 class="text-2xl font-semibold text-text mt-2">Edit service plan</h1>
  </div>

  <FormCard
    error={form?.error}
    action="?/update"
    submitLabel="Save changes"
    cancelHref="/customers/{customer?.id}/properties/{property?.id}"
  >
    <PlanFields values={plan} {technicians} />

    <div class="flex items-center justify-between py-2 border-t border-border">
      <div>
        <p class="text-sm font-medium text-text">Active</p>
        <p class="text-xs text-muted">Inactive plans won't generate new visits</p>
      </div>
      <button
        type="button"
        aria-label="Toggle active"
        onclick={() => (active = !active)}
        class="relative w-11 h-6 rounded-full transition-colors {active ? 'bg-primary' : 'bg-border'}"
      >
        <span
          class="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform {active ? 'translate-x-5' : ''}"
        ></span>
      </button>
      <input type="hidden" name="active" value={active} />
    </div>
  </FormCard>
</div>
