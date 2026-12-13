<!-- Card of "label  value" rows; rows without a value are hidden. -->
<script lang="ts" module>
	export interface DetailRow {
		label: string;
		value: string | number | null | undefined;
		capitalize?: boolean;
	}
</script>

<script lang="ts">
	interface Props {
		rows: DetailRow[];
		/** Tailwind width class of the label column. */
		labelWidth?: string;
		class?: string;
	}

	let { rows, labelWidth = 'w-24', class: className = '' }: Props = $props();
</script>

<div class="bg-card border border-border rounded-xl divide-y divide-border {className}">
	{#each rows as row (row.label)}
		{#if row.value}
			<div class="px-4 py-3 flex gap-4">
				<span class="text-sm text-muted flex-shrink-0 {labelWidth}">{row.label}</span>
				<span class="text-sm text-text {row.capitalize ? 'capitalize' : ''}">{row.value}</span>
			</div>
		{/if}
	{/each}
</div>
