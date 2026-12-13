<!--
	Trash button that asks "Sure? Yes / No" before posting to `action` with `fields` as hidden
	inputs.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from './Icon.svelte';

	interface Props {
		action: string;
		/** Hidden inputs sent with the form. */
		fields?: Record<string, string>;
		/** Tooltip / accessible label of the trash button. */
		title: string;
		size?: 'sm' | 'md';
	}

	let { action, fields = {}, title, size = 'sm' }: Props = $props();

	let confirming = $state(false);

	const sm = $derived(size === 'sm');
</script>

{#if confirming}
	<form
		method="POST"
		{action}
		use:enhance={() => {
			return async ({ update }) => {
				await update();
				confirming = false;
			};
		}}
		class="flex items-center gap-1"
	>
		{#each Object.entries(fields) as [name, value] (name)}
			<input type="hidden" {name} {value} />
		{/each}
		<span class="{sm ? 'text-xs' : 'text-sm'} text-muted">Sure?</span>
		<button
			type="submit"
			class="{sm
				? 'text-xs px-2 py-1.5'
				: 'text-sm px-3 py-1.5'} bg-danger text-white rounded-lg hover:opacity-90">Yes</button
		>
		<button
			type="button"
			onclick={() => (confirming = false)}
			class="{sm
				? 'text-xs px-2 py-1.5'
				: 'text-sm px-3 py-1.5'} border border-border rounded-lg hover:bg-surface">No</button
		>
	</form>
{:else}
	<button
		onclick={() => (confirming = true)}
		class="{sm
			? 'p-1.5'
			: 'p-2'} text-muted hover:text-danger border border-border rounded-lg hover:bg-red-50 transition-colors"
		{title}
		aria-label={title}
	>
		<Icon name="trash" size={sm ? 14 : 16} />
	</button>
{/if}
