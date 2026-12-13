<!--
	Actions for an in-progress visit: fill/edit checklist, Complete, Skip (with reason).
	Posts to `?/complete` and `?/skip` of the visit detail page.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';

	interface Props {
		visitId: string;
		hasChecklist: boolean;
		/** Keep `from=route` on the links and actions. */
		fromRoute: boolean;
	}

	let { visitId, hasChecklist, fromRoute }: Props = $props();

	let showSkip = $state(false);
	let skipReason = $state('');

	const routeQuery = $derived(fromRoute ? '&from=route' : '');
</script>

<a
	href="/visits/{visitId}/checklist{fromRoute ? '?from=route' : ''}"
	class="flex items-center justify-between {hasChecklist
		? 'bg-primary/5 border-primary/20'
		: 'bg-card border-border'} border rounded-xl px-4 py-3 mb-3 hover:bg-surface transition-colors"
>
	<div class="flex items-center gap-3">
		<div
			class="w-8 h-8 rounded-full {hasChecklist
				? 'bg-primary/20'
				: 'bg-primary/10'} flex items-center justify-center"
		>
			<Icon name="check-square" stroke="#0EA5E9" />
		</div>
		<div>
			<span class="text-sm font-medium text-text"
				>{hasChecklist ? 'Edit checklist' : 'Fill checklist'}</span
			>
			{#if hasChecklist}
				<p class="text-xs text-primary">Checklist completed ✓</p>
			{/if}
		</div>
	</div>
	<Icon name="chevron-right" />
</a>

{#if showSkip}
	<form method="POST" action="?/skip{routeQuery}" use:enhance class="mb-3">
		<p class="text-sm font-medium text-text mb-2">Why are you skipping?</p>
		<textarea
			name="skipReason"
			bind:value={skipReason}
			rows="2"
			placeholder="e.g. Gate locked, no access"
			class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary resize-none mb-2"
		></textarea>
		<div class="flex gap-2">
			<button
				type="submit"
				class="flex-1 py-2.5 bg-slate-100 text-slate-600 text-sm font-medium rounded-lg border border-slate-200 hover:bg-slate-200 transition-colors"
			>
				Confirm skip
			</button>
			<button
				type="button"
				onclick={() => (showSkip = false)}
				class="py-2.5 px-4 border border-border text-sm rounded-lg hover:bg-surface transition-colors"
			>
				Cancel
			</button>
		</div>
	</form>
{:else}
	<div class="flex gap-3 mb-3">
		<form method="POST" action="?/complete{routeQuery}" use:enhance class="flex-1">
			<button
				type="submit"
				class="w-full py-3 bg-green-500 text-white text-sm font-medium rounded-xl hover:bg-green-600 transition-colors"
			>
				Complete visit
			</button>
		</form>
		<button
			type="button"
			onclick={() => (showSkip = true)}
			class="py-3 px-5 border border-border text-sm text-muted rounded-xl hover:bg-surface transition-colors"
		>
			Skip
		</button>
	</div>
{/if}
