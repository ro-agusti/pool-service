<!-- Card with an icon/title/subtitle header that expands to show its content. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon, { type IconName } from '$lib/components/Icon.svelte';

	interface Props {
		icon: IconName;
		/** Icon stroke colour (hex). */
		iconColor: string;
		title: string;
		subtitle: string;
		/** Red border and title for destructive actions. */
		danger?: boolean;
		open?: boolean;
		children: Snippet;
	}

	let {
		icon,
		iconColor,
		title,
		subtitle,
		danger = false,
		open = $bindable(false),
		children
	}: Props = $props();
</script>

<div
	class="bg-card border rounded-xl overflow-hidden {danger ? 'border-red-200' : 'border-border'}"
>
	<button
		type="button"
		aria-expanded={open}
		onclick={() => (open = !open)}
		class="w-full flex items-center justify-between px-4 py-3 transition-colors {danger
			? 'hover:bg-red-50'
			: 'hover:bg-surface'}"
	>
		<div class="flex items-center gap-3">
			<div
				class="w-8 h-8 rounded-full flex items-center justify-center {danger
					? 'bg-red-50'
					: 'bg-amber-50'}"
			>
				<Icon name={icon} stroke={iconColor} />
			</div>
			<div class="text-left">
				<p class="text-sm font-medium {danger ? 'text-danger' : 'text-text'}">{title}</p>
				<p class="text-xs text-muted">{subtitle}</p>
			</div>
		</div>
		<Icon name="chevron-down" class="text-muted transition-transform {open ? 'rotate-180' : ''}" />
	</button>
	{#if open}
		{@render children()}
	{/if}
</div>
