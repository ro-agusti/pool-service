<!-- Bullet list with ✓ marks (landing page). -->
<script lang="ts">
	let { items }: { items: string[] } = $props();
</script>

<ul class="space-y-2">
	{#each items as item (item)}
		<li class="flex items-start gap-2 text-sm text-slate-500">
			<span class="text-primary font-bold mt-0.5">✓</span>{item}
		</li>
	{/each}
</ul>
