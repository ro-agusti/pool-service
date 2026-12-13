<script lang="ts">
	import { page } from '$app/state';
	import type { PageData, ActionData } from './$types';
	import MemberRow from '$lib/components/team/MemberRow.svelte';
	import NewTechnicianForm from '$lib/components/team/NewTechnicianForm.svelte';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let { team } = $derived(data);

	let showForm = $state(false);
	const currentUserId = $derived(page.data.user?.id);
</script>

<div>
	<div class="flex items-center justify-between mb-6">
		<div>
			<a href="/settings" class="text-sm text-muted hover:text-text transition-colors">← Settings</a
			>
			<h1 class="text-xl font-semibold text-text mt-1">Team</h1>
			<p class="text-sm text-muted">Manage technicians in your organisation</p>
		</div>
		{#if !showForm}
			<button
				onclick={() => (showForm = true)}
				class="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
			>
				+ Add technician
			</button>
		{/if}
	</div>

	{#if form?.error}
		<div class="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-danger">
			{form.error}
		</div>
	{/if}

	{#if showForm}
		<NewTechnicianForm onclose={() => (showForm = false)} />
	{/if}

	{#if team.length === 0}
		<div class="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
			No team members yet
		</div>
	{:else}
		<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
			{#each team as member (member.id)}
				<MemberRow {member} isCurrentUser={member.id === currentUserId} />
			{/each}
		</div>
	{/if}
</div>
