<script lang="ts">
	import type { ActionData, PageData } from './$types';
	import Icon from '$lib/components/Icon.svelte';
	import AssignedProperties from '$lib/components/team/AssignedProperties.svelte';
	import AwayBanner from '$lib/components/team/AwayBanner.svelte';
	import MemberActions from '$lib/components/team/MemberActions.svelte';
	import MemberAvatar from '$lib/components/team/MemberAvatar.svelte';
	import MemberDetails from '$lib/components/team/MemberDetails.svelte';
	import MemberEditForm from '$lib/components/team/MemberEditForm.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let { member, plans, pendingVisits } = $derived(data);

	let editing = $state(false);
</script>

<div>
	<div class="mb-6">
		<a href="/settings/team" class="text-sm text-muted hover:text-text transition-colors">← Team</a>
		<div class="flex items-center justify-between mt-2">
			<div class="flex items-center gap-3">
				<MemberAvatar name={member.name} status={member.status} size="md" />
				<div>
					<div class="flex items-center gap-2">
						<h1 class="text-xl font-semibold text-text">{member.name}</h1>
						{#if member.status === 'away'}
							<span
								class="text-xs px-2 py-0.5 rounded-full border bg-amber-50 text-amber-600 border-amber-200"
								>Away</span
							>
						{:else if member.status === 'deactivated'}
							<span
								class="text-xs px-2 py-0.5 rounded-full border bg-red-50 text-red-500 border-red-200"
								>Deactivated</span
							>
						{/if}
					</div>
					<p class="text-sm text-muted">{member.email}</p>
				</div>
			</div>

			{#if member.status !== 'deactivated'}
				<button
					aria-label={editing ? 'Close edit form' : 'Edit details'}
					onclick={() => (editing = !editing)}
					class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
				>
					<Icon name="edit" />
				</button>
			{/if}
		</div>
	</div>

	{#if form?.error}
		<p
			class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
			role="alert"
		>
			{form.error}
		</p>
	{/if}

	{#if member.status === 'away' && member.away_from && member.away_to}
		<AwayBanner from={member.away_from} to={member.away_to} />
	{/if}

	{#if editing}
		<MemberEditForm {member} onclose={() => (editing = false)} />
	{:else}
		<MemberDetails {member} assignedCount={plans.length} pendingVisits={pendingVisits ?? 0} />
	{/if}

	<AssignedProperties {plans} />

	<MemberActions {member} assignedCount={plans.length} />
</div>
