<!-- Initial in a circle, tinted by status (red deactivated, amber away). -->
<script lang="ts">
	import type { MemberStatus } from '$lib/utils/availability';

	interface Props {
		name: string | null;
		status: MemberStatus;
		size?: 'sm' | 'md';
	}

	let { name, status, size = 'sm' }: Props = $props();

	const tone = $derived(
		status === 'deactivated'
			? 'bg-red-50 text-red-400'
			: status === 'away'
				? 'bg-amber-50 text-amber-500'
				: 'bg-primary/10 text-primary'
	);
</script>

<div
	class="rounded-full flex items-center justify-center flex-shrink-0 font-medium {tone} {size ===
	'md'
		? 'w-10 h-10 text-lg'
		: 'w-9 h-9 text-sm'}"
>
	{name?.charAt(0).toUpperCase() ?? '?'}
</div>
