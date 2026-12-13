<!-- Business details form (logo, name, ABN, contact, address). Posts to `?/save`. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import AuAddressFields from '$lib/components/forms/AuAddressFields.svelte';
	import type { InvoiceOrg } from '$lib/invoice';
	import LogoUploader from './LogoUploader.svelte';

	interface Props {
		/** Current settings, or null the first time. */
		org: InvoiceOrg | null;
		/** Shown only when there are saved settings to go back to. */
		oncancel?: () => void;
		onsaved: () => void;
	}

	let { org, oncancel, onsaved }: Props = $props();

	// Initial value only; the uploader owns it while the form is open.
	// svelte-ignore state_referenced_locally
	let logoUrl = $state(org?.logo_url ?? '');
	let saving = $state(false);

	const labelClass = 'block text-xs font-medium text-muted mb-1';
	const inputClass =
		'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white text-text focus:outline-none focus:ring-2 focus:ring-primary';
</script>

<form
	method="POST"
	action="?/save"
	use:enhance={() => {
		saving = true;
		return async ({ update }) => {
			await update();
			saving = false;
			onsaved();
		};
	}}
>
	<div class="bg-card border border-border rounded-xl p-4 space-y-3">
		<LogoUploader bind:url={logoUrl} />

		<div>
			<label for="business_name" class={labelClass}>Business name</label>
			<input
				id="business_name"
				name="business_name"
				type="text"
				value={org?.business_name ?? ''}
				placeholder="Clearwave Pool Services"
				class={inputClass}
			/>
		</div>

		<div>
			<label for="abn" class={labelClass}>ABN</label>
			<input
				id="abn"
				name="abn"
				type="text"
				value={org?.abn ?? ''}
				placeholder="12 345 678 901"
				class={inputClass}
			/>
		</div>

		<div class="grid grid-cols-2 gap-3">
			<div>
				<label for="phone" class={labelClass}>Phone</label>
				<input
					id="phone"
					name="phone"
					type="text"
					value={org?.phone ?? ''}
					placeholder="0400 000 000"
					class={inputClass}
				/>
			</div>
			<div>
				<label for="email" class={labelClass}>Email</label>
				<input
					id="email"
					name="email"
					type="email"
					value={org?.email ?? ''}
					placeholder="hello@business.com.au"
					class={inputClass}
				/>
			</div>
		</div>

		<AuAddressFields
			values={org ?? {}}
			streetLabel="Address"
			compact
			placeholders={{ suburb: 'Manly', postcode: '2095' }}
			{labelClass}
			{inputClass}
		/>
	</div>

	<div class="flex gap-3 mt-3">
		{#if oncancel}
			<button
				type="button"
				onclick={oncancel}
				class="flex-1 py-2.5 border border-border text-sm text-muted rounded-xl hover:bg-surface transition-colors"
			>
				Cancel
			</button>
		{/if}
		<button
			type="submit"
			disabled={saving}
			class="flex-1 py-2.5 bg-primary text-white text-sm font-medium rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50"
		>
			{saving ? 'Saving…' : 'Save'}
		</button>
	</div>
</form>
