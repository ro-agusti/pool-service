<!-- Section with a clickable heading that shows/hides its content. Optional header actions. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';

	interface Props {
		title: string;
		open?: boolean;
		/** Shown next to the chevron while open (e.g. an "Add" button). */
		actions?: Snippet;
		children: Snippet;
		class?: string;
	}

	let { title, open = $bindable(true), actions, children, class: className = '' }: Props = $props();
</script>

<section class={className}>
	<div class="flex items-center justify-between mb-2">
		<button
			type="button"
			aria-expanded={open}
			onclick={() => (open = !open)}
			class="flex-1 flex items-center justify-between gap-2 text-left"
		>
			<h2 class="text-lg font-medium text-text">{title}</h2>
		</button>
		<div class="flex items-center gap-2">
			{#if open && actions}
				{@render actions()}
			{/if}
			<button
				type="button"
				aria-label={open ? `Collapse ${title}` : `Expand ${title}`}
				onclick={() => (open = !open)}
			>
				<Icon
					name="chevron-down"
					class="text-muted transition-transform {open ? 'rotate-180' : ''}"
				/>
			</button>
		</div>
	</div>
	{#if open}
		{@render children()}
	{/if}
</section>
