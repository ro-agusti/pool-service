<script lang="ts">
  import FormCard from '$lib/components/forms/FormCard.svelte'
  import PropertyFields from '$lib/components/forms/PropertyFields.svelte'
  import type { PageData, ActionData } from './$types'

  let { data, form }: { data: PageData; form: ActionData } = $props()
  let { property, customer } = $derived(data)
</script>

<div class="max-w-lg">
  <div class="mb-6">
    <a href="/customers/{customer?.id}" class="text-sm text-muted hover:text-text transition-colors">← {customer?.name}</a>
    <h1 class="text-2xl font-semibold text-text mt-2">Edit property</h1>
  </div>

  <FormCard error={form?.error} submitLabel="Save changes" cancelHref="/customers/{customer?.id}">
    <PropertyFields
      values={{ ...property, ...form }}
      hint="Coordinates will be re-detected from the updated address"
    />
  </FormCard>
</div>
