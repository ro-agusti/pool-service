<!-- Row of toggle buttons for picking one option (e.g. Active / Inactive / All). -->
<script lang="ts" generics="T extends string">
	interface Props {
		options: readonly { value: T; label: string }[];
		value: T;
		/** Accessible name of the group. */
		label: string;
		class?: string;
	}

	let { options, value = $bindable(), label, class: className = 'flex' }: Props = $props();
</script>

<div
	role="group"
	aria-label={label}
	class="rounded-lg border border-border overflow-hidden text-xs {className}"
>
	{#each options as option (option.value)}
		<button
			type="button"
			aria-pressed={value === option.value}
			onclick={() => (value = option.value)}
			class="px-3 py-1.5 transition-colors whitespace-nowrap {value === option.value
				? 'bg-primary text-white'
				: 'bg-card text-muted hover:bg-surface'}"
		>
			{option.label}
		</button>
	{/each}
</div>
