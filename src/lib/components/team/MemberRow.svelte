<!--
	A team list row: avatar, name, status/role badge, email, and (for deactivated technicians)
	a two-step permanent delete. Posts to `?/deleteTechnician` of the team page.
-->
<script lang="ts">
	import ConfirmDeleteButton from '$lib/components/ConfirmDeleteButton.svelte';
	import type { MemberStatus } from '$lib/utils/availability';
	import { formatDate } from '$lib/utils/format';
	import MemberAvatar from './MemberAvatar.svelte';

	interface Props {
		member: {
			id: string;
			name: string | null;
			email: string | null;
			role: string;
			status: MemberStatus;
			/** Has a current or upcoming away period. */
			awayPlanned: boolean;
			away_from: string | null;
			away_to: string | null;
		};
		isCurrentUser: boolean;
	}

	let { member, isCurrentUser }: Props = $props();

	const badge = $derived.by(() => {
		if (member.status === 'away' || member.awayPlanned) {
			const range =
				member.away_from && member.away_to
					? ` · ${formatDate(member.away_from)} – ${formatDate(member.away_to)}`
					: '';
			const label = member.status === 'away' ? 'Away' : 'Away soon';
			return { text: `${label}${range}`, cls: 'bg-amber-50 text-amber-600 border-amber-200' };
		}
		if (member.status === 'deactivated')
			return { text: 'Deactivated', cls: 'bg-red-50 text-red-500 border-red-200' };
		if (member.role === 'admin')
			return { text: 'Admin', cls: 'bg-violet-50 text-violet-600 border-violet-200' };
		return { text: 'Technician', cls: 'bg-sky-50 text-sky-600 border-sky-200' };
	});

	const canDelete = $derived(
		member.status === 'deactivated' && member.role !== 'admin' && !isCurrentUser
	);
</script>

<div
	class="px-4 py-3 flex items-center gap-3 {member.status === 'deactivated' ? 'opacity-60' : ''}"
>
	<a
		href="/settings/team/{member.id}"
		class="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
	>
		<MemberAvatar name={member.name} status={member.status} />
		<div class="flex-1 min-w-0">
			<div class="flex items-center gap-2 flex-wrap">
				<p class="text-sm font-medium text-text truncate">{member.name}</p>
				{#if isCurrentUser}
					<span class="text-xs text-muted">(you)</span>
				{/if}
				<span class="text-xs px-2 py-0.5 rounded-full border flex-shrink-0 {badge.cls}">
					{badge.text}
				</span>
			</div>
			<p class="text-xs text-muted truncate">{member.email}</p>
		</div>
	</a>

	{#if canDelete}
		<ConfirmDeleteButton
			action="?/deleteTechnician"
			fields={{ userId: member.id }}
			title="Delete permanently"
		/>
	{/if}
</div>
