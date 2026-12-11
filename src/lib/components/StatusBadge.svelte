<script lang="ts">
	import { VISIT_STATUS_STYLES, type VisitStatus } from '$lib/constants';

	let { status, size = 'sm' }: { status: string; size?: 'sm' | 'md' } = $props();

	const style = $derived(VISIT_STATUS_STYLES[status as VisitStatus] ?? VISIT_STATUS_STYLES.pending);
</script>

<span
	class="text-xs px-2 rounded-full border capitalize flex-shrink-0 {size === 'md'
		? 'py-1'
		: 'py-0.5'} {style}"
>
	{status.replace('_', ' ')}
</span>
