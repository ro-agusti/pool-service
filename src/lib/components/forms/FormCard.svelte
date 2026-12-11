<script lang="ts">
  import { enhance } from '$app/forms'
  import type { Snippet } from 'svelte'

  interface Props {
    /** Error message returned by the action (`fail(…, { error })`). */
    error?: string | null
    /** Named action, e.g. '?/update'. Omit for the default action. */
    action?: string
    submitLabel: string
    savingLabel?: string
    cancelHref: string
    children: Snippet
  }

  let { error = null, action, submitLabel, savingLabel = 'Saving…', cancelHref, children }: Props =
    $props()

  let loading = $state(false)
</script>

<div class="bg-card border border-border rounded-xl p-6">
  {#if error}
    <div class="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
      {error}
    </div>
  {/if}

  <form
    method="POST"
    {action}
    use:enhance={() => {
      loading = true
      return async ({ update }) => {
        await update()
        loading = false
      }
    }}
  >
    <div class="space-y-4">
      {@render children()}

      <div class="flex gap-3 pt-2">
        <button type="submit" disabled={loading} class="btn-primary flex-1">
          {loading ? savingLabel : submitLabel}
        </button>
        <a href={cancelHref} class="btn-secondary">Cancel</a>
      </div>
    </div>
  </form>
</div>
