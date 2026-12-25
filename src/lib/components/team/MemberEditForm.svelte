<!-- "Edit details" form for a team member. Posts to `?/updateMember`; closes after a successful save. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import AddressInput from '$lib/components/forms/AddressInput.svelte';
	import WorkingDaysPicker from '$lib/components/forms/WorkingDaysPicker.svelte';
	import { DEFAULT_WORKING_DAYS } from '$lib/utils/availability';

	interface Props {
		member: {
			name: string | null;
			email: string | null;
			phone: string | null;
			address: string | null;
			working_days: number[] | null;
		};
		onclose: () => void;
	}

	let { member, onclose }: Props = $props();

	// Initial values only; the form owns them while open (it's remounted on each edit).
	// svelte-ignore state_referenced_locally
	let name = $state(member.name ?? '');
	// svelte-ignore state_referenced_locally
	let email = $state(member.email ?? '');
	// svelte-ignore state_referenced_locally
	let phone = $state(member.phone ?? '');
	// svelte-ignore state_referenced_locally
	let address = $state(member.address ?? '');
	// svelte-ignore state_referenced_locally
	let workingDays = $state([...(member.working_days ?? DEFAULT_WORKING_DAYS)]);
	let saving = $state(false);

	const inputClass =
		'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary';
</script>

<div class="bg-card border border-border rounded-xl p-4 mb-6">
	<h2 class="text-sm font-medium text-text mb-3">Edit details</h2>
	<form
		method="POST"
		action="?/updateMember"
		use:enhance={() => {
			saving = true;
			return async ({ result, update }) => {
				await update();
				saving = false;
				// Stay open on failure so the error shows next to what was typed.
				if (result.type === 'success') onclose();
			};
		}}
	>
		<div class="space-y-3">
			<div>
				<label for="member-name" class="block text-xs text-muted mb-1">Name</label>
				<input id="member-name" type="text" name="name" bind:value={name} class={inputClass} />
			</div>
			<div>
				<label for="member-email" class="block text-xs text-muted mb-1">Email</label>
				<input id="member-email" type="email" name="email" bind:value={email} class={inputClass} />
			</div>
			<div>
				<label for="member-phone" class="block text-xs text-muted mb-1">Phone</label>
				<input
					id="member-phone"
					type="text"
					name="phone"
					bind:value={phone}
					placeholder="0400 000 000"
					class={inputClass}
				/>
			</div>
			<div>
				<label for="member-address" class="block text-xs text-muted mb-1">Address</label>
				<AddressInput id="member-address" bind:value={address} />
			</div>
			<fieldset>
				<legend class="block text-xs text-muted mb-2">Working days</legend>
				<WorkingDaysPicker bind:value={workingDays} />
			</fieldset>
		</div>
		<div class="flex gap-2 mt-4">
			<button
				type="submit"
				disabled={saving}
				class="flex-1 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-50"
			>
				{saving ? 'Saving…' : 'Save'}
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
