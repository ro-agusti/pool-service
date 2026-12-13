<!-- Xero "X" square. -->
<script lang="ts">
	let { size = 'md', title }: { size?: 'sm' | 'md' | 'lg'; title?: string } = $props();

	const cls = $derived(
		size === 'sm'
			? 'w-3.5 h-3.5 text-[8px]'
			: size === 'lg'
				? 'w-5 h-5 text-[10px]'
				: 'w-4 h-4 text-[9px]'
	);
</script>

<div class="rounded bg-[#13B5EA] flex items-center justify-center flex-shrink-0 {cls}" {title}>
	<span class="text-white font-bold leading-none">X</span>
</div>
