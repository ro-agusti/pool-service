<!-- Read-only details of a team member: phone, address, role, working days and workload. -->
<script lang="ts">
	import DetailRows from '$lib/components/DetailRows.svelte';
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

<DetailRows {rows} class="mb-6" />
