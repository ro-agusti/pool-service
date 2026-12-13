<!--
	Mon → Sun toggle chips for `users.working_days` (1 = Mon … 7 = Sun). Each selected day is
	submitted as a `working_days` field.
-->
<script lang="ts">
	import { WEEKDAYS_SHORT } from '$lib/constants';

	let { value = $bindable() }: { value: number[] } = $props();

	function toggle(day: number) {
		value = value.includes(day)
			? value.filter((d) => d !== day)
			: [...value, day].sort((a, b) => a - b);
	}
</script>

<div class="flex gap-1.5 flex-wrap">
	{#each WEEKDAYS_SHORT as label, i (label)}
		{@const day = i + 1}
		<label class="cursor-pointer">
			<input
				type="checkbox"
				name="working_days"
				value={day}
				checked={value.includes(day)}
				onchange={() => toggle(day)}
				class="sr-only"
			/>
			<span
				class="inline-block px-2.5 py-1 text-xs rounded-lg border transition-colors {value.includes(
					day
				)
					? 'bg-primary text-white border-primary'
					: 'border-border text-muted hover:bg-surface'}"
			>
				{label}
			</span>
		</label>
	{/each}
</div>
