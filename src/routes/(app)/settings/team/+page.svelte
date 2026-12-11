<!-- src/routes/(app)/settings/team/+page.svelte -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public';
	import type { PageData, ActionData } from './$types';
	import { WEEKDAYS_SHORT } from '$lib/constants';

	let { data, form }: { data: PageData; form: ActionData } = $props();
	let { team } = $derived(data);

	let showForm = $state(false);
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let phone = $state('');
	let address = $state('');
	let workingDays = $state<number[]>([1, 2, 3, 4, 5]);
	let showPassword = $state(false);
	let confirmDeleteId = $state<string | null>(null);
	let loading = $state(false);

	const dayLabels = WEEKDAYS_SHORT;
	const currentUserId = $derived(page.data.user?.id);

	let newAddressInput: HTMLInputElement;

	function initNewMemberMaps() {
		if (!newAddressInput) return;
		const autocomplete = new (window as any).google.maps.places.Autocomplete(newAddressInput, {
			componentRestrictions: { country: 'au' },
			fields: ['formatted_address'],
			types: ['address']
		});
		autocomplete.addListener('place_changed', () => {
			const place = autocomplete.getPlace();
			if (place.formatted_address) address = place.formatted_address;
		});
	}

	function loadNewMemberMaps() {
		if ((window as any).google?.maps?.places) {
			initNewMemberMaps();
			return;
		}
		(window as any).initNewMemberMaps = initNewMemberMaps;
		const script = document.createElement('script');
		script.src = `https://maps.googleapis.com/maps/api/js?key=${PUBLIC_GOOGLE_MAPS_KEY}&libraries=places&callback=initNewMemberMaps`;
		script.async = true;
		script.defer = true;
		document.head.appendChild(script);
	}

	function cancelForm() {
		showForm = false;
		name = '';
		email = '';
		password = '';
		phone = '';
		address = '';
		workingDays = [1, 2, 3, 4, 5];
	}

	function formatDate(d: string | null) {
		if (!d) return '';
		return new Date(d + 'T00:00:00').toLocaleDateString('en-AU', {
			day: 'numeric',
			month: 'short'
		});
	}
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
				onclick={() => {
					showForm = true;
					setTimeout(() => loadNewMemberMaps(), 50);
				}}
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
		<div class="bg-card border border-border rounded-xl p-4 mb-6">
			<h2 class="text-sm font-medium text-text mb-4">New technician</h2>
			<form
				method="POST"
				action="?/createTechnician"
				use:enhance={() => {
					loading = true;
					return async ({ update, result }) => {
						await update();
						loading = false;
						if (result.type === 'success') cancelForm();
					};
				}}
			>
				<div class="space-y-3">
					<div>
						<label class="block text-xs text-muted mb-1">Full name</label>
						<input
							type="text"
							name="name"
							bind:value={name}
							placeholder="e.g. James Smith"
							class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
							required
						/>
					</div>
					<div>
						<label class="block text-xs text-muted mb-1">Email</label>
						<input
							type="email"
							name="email"
							bind:value={email}
							placeholder="james@example.com"
							class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
							required
						/>
					</div>
					<div>
						<label class="block text-xs text-muted mb-1">Temporary password</label>
						<div class="relative">
							<input
								type={showPassword ? 'text' : 'password'}
								name="password"
								bind:value={password}
								placeholder="Min. 6 characters"
								class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary pr-10"
								required
							/>
							<button
								type="button"
								onclick={() => (showPassword = !showPassword)}
								class="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text transition-colors"
							>
								{#if showPassword}
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="14"
										height="14"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										viewBox="0 0 24 24"
										><path
											d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"
										/><path
											d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"
										/><line x1="1" y1="1" x2="23" y2="23" /></svg
									>
								{:else}
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="14"
										height="14"
										fill="none"
										stroke="currentColor"
										stroke-width="2"
										stroke-linecap="round"
										stroke-linejoin="round"
										viewBox="0 0 24 24"
										><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle
											cx="12"
											cy="12"
											r="3"
										/></svg
									>
								{/if}
							</button>
						</div>
						<p class="text-xs text-muted mt-1">
							Share this with the technician — they can reset it later
						</p>
					</div>
					<div>
						<label class="block text-xs text-muted mb-1">Phone</label>
						<input
							type="text"
							name="phone"
							bind:value={phone}
							placeholder="0400 000 000"
							class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
						/>
					</div>
					<div>
						<label class="block text-xs text-muted mb-1">Address</label>
						<input
							type="text"
							name="address"
							bind:value={address}
							bind:this={newAddressInput}
							placeholder="Start typing an address…"
							class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
						/>
					</div>
					<div>
						<label class="block text-xs text-muted mb-2">Working days</label>
						<div class="flex gap-1.5 flex-wrap">
							{#each dayLabels as label, d (label)}
								<label class="cursor-pointer">
									<input
										type="checkbox"
										name="working_days"
										value={d}
										checked={workingDays.includes(d)}
										onchange={() => {
											workingDays = workingDays.includes(d)
												? workingDays.filter((x) => x !== d)
												: [...workingDays, d].sort();
										}}
										class="sr-only"
									/>
									<span
										class="inline-block px-2.5 py-1 text-xs rounded-lg border transition-colors
                    {workingDays.includes(d)
											? 'bg-primary text-white border-primary'
											: 'border-border text-muted hover:bg-surface'}"
									>
										{label}
									</span>
								</label>
							{/each}
						</div>
					</div>
				</div>
				<div class="flex gap-2 mt-4">
					<button
						type="submit"
						disabled={loading}
						class="flex-1 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
					>
						{loading ? 'Creating…' : 'Create technician'}
					</button>
					<button
						type="button"
						onclick={cancelForm}
						class="py-2 px-4 border border-border text-sm rounded-lg hover:bg-surface transition-colors"
					>
						Cancel
					</button>
				</div>
			</form>
		</div>
	{/if}

	{#if team.length === 0}
		<div class="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
			No team members yet
		</div>
	{:else}
		<div class="bg-card border border-border rounded-xl overflow-hidden">
			{#each team as member, i (member.id)}
				<div
					class="px-4 py-3 flex items-center gap-3 {i !== 0 ? 'border-t border-border' : ''}
          {member.status === 'deactivated' ? 'opacity-60' : ''}"
				>
					<a
						href="/settings/team/{member.id}"
						class="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
					>
						<!-- Avatar -->
						<div
							class="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0
              {member.status === 'deactivated'
								? 'bg-red-50'
								: member.status === 'away'
									? 'bg-amber-50'
									: 'bg-primary/10'}"
						>
							<span
								class="text-sm font-medium
                {member.status === 'deactivated'
									? 'text-red-400'
									: member.status === 'away'
										? 'text-amber-500'
										: 'text-primary'}"
							>
								{member.name?.charAt(0).toUpperCase() ?? '?'}
							</span>
						</div>

						<div class="flex-1 min-w-0">
							<div class="flex items-center gap-2 flex-wrap">
								<p class="text-sm font-medium text-text truncate">{member.name}</p>
								{#if member.id === currentUserId}
									<span class="text-xs text-muted">(you)</span>
								{/if}
								<!-- Status badge -->
								{#if member.status === 'away'}
									<span
										class="text-xs px-2 py-0.5 rounded-full border bg-amber-50 text-amber-600 border-amber-200 flex-shrink-0"
									>
										Away · {formatDate(member.away_from)} – {formatDate(member.away_to)}
									</span>
								{:else if member.status === 'deactivated'}
									<span
										class="text-xs px-2 py-0.5 rounded-full border bg-red-50 text-red-500 border-red-200 flex-shrink-0"
									>
										Deactivated
									</span>
								{:else if member.role === 'admin'}
									<span
										class="text-xs px-2 py-0.5 rounded-full border bg-violet-50 text-violet-600 border-violet-200 flex-shrink-0"
									>
										Admin
									</span>
								{:else}
									<span
										class="text-xs px-2 py-0.5 rounded-full border bg-sky-50 text-sky-600 border-sky-200 flex-shrink-0"
									>
										Technician
									</span>
								{/if}
							</div>
							<p class="text-xs text-muted truncate">{member.email}</p>
						</div>
					</a>

					<!-- Delete (only for deactivated non-admin) -->
					{#if member.status === 'deactivated' && member.role !== 'admin' && member.id !== currentUserId}
						{#if confirmDeleteId === member.id}
							<form
								method="POST"
								action="?/deleteTechnician"
								use:enhance={() => {
									return async ({ update }) => {
										await update();
										confirmDeleteId = null;
									};
								}}
								class="flex items-center gap-1"
							>
								<input type="hidden" name="userId" value={member.id} />
								<span class="text-xs text-muted">Sure?</span>
								<button type="submit" class="text-xs px-2 py-1 bg-danger text-white rounded-lg"
									>Yes</button
								>
								<button
									type="button"
									onclick={() => (confirmDeleteId = null)}
									class="text-xs px-2 py-1 border border-border rounded-lg hover:bg-surface"
									>No</button
								>
							</form>
						{:else}
							<button
								onclick={() => (confirmDeleteId = member.id)}
								class="p-1.5 text-muted hover:text-danger border border-border rounded-lg hover:bg-red-50 transition-colors"
								title="Delete permanently"
							>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="14"
									height="14"
									fill="none"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
									stroke-linejoin="round"
									viewBox="0 0 24 24"
									><polyline points="3 6 5 6 21 6" /><path
										d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"
									/><path d="M10 11v6" /><path d="M14 11v6" /><path
										d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"
									/></svg
								>
							</button>
						{/if}
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
