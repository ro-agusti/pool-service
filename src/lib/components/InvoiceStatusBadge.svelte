<!-- Invoice status pill: green paid, red overdue, amber otherwise. -->
<script lang="ts">
	interface Props {
		status: string | null | undefined;
		/** Prefix shown before the status, e.g. "$". */
		prefix?: string;
	}

	let { status, prefix = '' }: Props = $props();

	const tone = $derived(
		status === 'paid'
			? 'bg-green-50 text-green-600 border-green-200'
			: status === 'overdue'
				? 'bg-red-50 text-red-500 border-red-200'
				: 'bg-amber-50 text-amber-600 border-amber-200'
	);
</script>

<span class="text-xs px-2 py-0.5 rounded-full border capitalize {tone}">
	{prefix ? `${prefix} ` : ''}{status}
</span>
