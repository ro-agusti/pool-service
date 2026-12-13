<!--
	"View invoice" when one exists, "Create invoice" once the visit is completed with a checklist,
	otherwise a disabled row saying what's missing.
-->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';

	interface Props {
		visitId: string;
		visitStatus: string;
		hasChecklist: boolean;
		invoice: { status: string | null } | null | undefined;
	}

	let { visitId, visitStatus, hasChecklist, invoice }: Props = $props();

	const rowClass =
		'flex items-center justify-between bg-card border border-border rounded-xl px-4 py-3 hover:bg-surface transition-colors';
</script>

{#snippet fileIcon(bg: string, stroke: string)}
	<div class="w-8 h-8 rounded-full {bg} flex items-center justify-center">
		<Icon name="file-text" {stroke} />
	</div>
{/snippet}

<div class="mb-4">
	{#if invoice}
		<a href="/visits/{visitId}/invoice" class={rowClass}>
			<div class="flex items-center gap-3">
				{@render fileIcon('bg-amber-50', '#f59e0b')}
				<div>
					<span class="text-sm font-medium text-text">View invoice</span>
					<p class="text-xs text-muted capitalize">{invoice.status}</p>
				</div>
			</div>
			<Icon name="chevron-right" />
		</a>
	{:else if visitStatus === 'completed' && hasChecklist}
		<a href="/visits/{visitId}/invoice" class={rowClass}>
			<div class="flex items-center gap-3">
				{@render fileIcon('bg-slate-100', '#64748b')}
				<span class="text-sm font-medium text-text">Create invoice</span>
			</div>
			<Icon name="chevron-right" />
		</a>
	{:else}
		<div
			class="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3 opacity-50"
		>
			{@render fileIcon('bg-slate-100', '#64748b')}
			<div>
				<span class="text-sm font-medium text-text">Create invoice</span>
				<p class="text-xs text-muted">
					{visitStatus !== 'completed' ? 'Complete the visit first' : 'Fill the checklist first'}
				</p>
			</div>
		</div>
	{/if}
</div>
