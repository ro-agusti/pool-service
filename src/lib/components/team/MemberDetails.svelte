<!-- Read-only details of a team member: phone, address, role, working days and workload. -->
<script lang="ts">
	import { formatWorkingDays } from '$lib/utils/availability';

	interface Props {
		member: {
			phone: string | null;
			address: string | null;
			role: string;
			working_days: number[] | null;
		};
		assignedCount: number;
		pendingVisits: number;
	}

	let { member, assignedCount, pendingVisits }: Props = $props();

	const rows = $derived([
		{ label: 'Phone', value: member.phone },
		{ label: 'Address', value: member.address },
		{ label: 'Role', value: member.role, capitalize: true },
		{ label: 'Works', value: formatWorkingDays(member.working_days) },
		{ label: 'Properties', value: `${assignedCount} assigned` },
		{ label: 'Pending', value: `${pendingVisits} upcoming visits` }
	]);
</script>

<div class="bg-card border border-border rounded-xl divide-y divide-border mb-6">
	{#each rows as row (row.label)}
		{#if row.value}
			<div class="px-4 py-3 flex gap-4">
				<span class="text-sm text-muted w-24 flex-shrink-0">{row.label}</span>
				<span class="text-sm text-text {row.capitalize ? 'capitalize' : ''}">{row.value}</span>
			</div>
		{/if}
	{/each}
</div>
