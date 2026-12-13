<!-- "New technician" form. Posts to `?/createTechnician` of the team page; closes on success. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import AddressInput from '$lib/components/forms/AddressInput.svelte';
	import PasswordInput from '$lib/components/forms/PasswordInput.svelte';
	import WorkingDaysPicker from '$lib/components/forms/WorkingDaysPicker.svelte';
	import { DEFAULT_WORKING_DAYS } from '$lib/utils/availability';

	let { onclose }: { onclose: () => void } = $props();

	let name = $state('');
	let email = $state('');
	let password = $state('');
	let phone = $state('');
	let address = $state('');
	let workingDays = $state([...DEFAULT_WORKING_DAYS]);
	let loading = $state(false);

	const inputClass =
		'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary';
</script>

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
				if (result.type === 'success') onclose();
			};
		}}
	>
		<div class="space-y-3">
			<div>
				<label for="new-name" class="block text-xs text-muted mb-1">Full name</label>
				<input
					id="new-name"
					type="text"
					name="name"
					bind:value={name}
					placeholder="e.g. James Smith"
					class={inputClass}
					required
				/>
			</div>
			<div>
				<label for="new-email" class="block text-xs text-muted mb-1">Email</label>
				<input
					id="new-email"
					type="email"
					name="email"
					bind:value={email}
					placeholder="james@example.com"
					class={inputClass}
					required
				/>
			</div>
			<div>
				<label for="new-password" class="block text-xs text-muted mb-1">Temporary password</label>
				<PasswordInput
					id="new-password"
					bind:value={password}
					placeholder="Min. 6 characters"
					autocomplete="new-password"
					required
				/>
				<p class="text-xs text-muted mt-1">
					Share this with the technician — they can reset it later
				</p>
			</div>
			<div>
				<label for="new-phone" class="block text-xs text-muted mb-1">Phone</label>
				<input
					id="new-phone"
					type="text"
					name="phone"
					bind:value={phone}
					placeholder="0400 000 000"
					class={inputClass}
				/>
			</div>
			<div>
				<label for="new-address" class="block text-xs text-muted mb-1">Address</label>
				<AddressInput
					id="new-address"
					bind:value={address}
					placeholder="Start typing an address…"
				/>
			</div>
			<fieldset>
				<legend class="block text-xs text-muted mb-2">Working days</legend>
				<WorkingDaysPicker bind:value={workingDays} />
			</fieldset>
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
				onclick={onclose}
				class="py-2 px-4 border border-border text-sm rounded-lg hover:bg-surface transition-colors"
			>
				Cancel
			</button>
		</div>
	</form>
</div>
