<!-- Business details form (logo, name, ABN, contact, address). Posts to `?/save`. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import AuAddressFields from '$lib/components/forms/AuAddressFields.svelte';
	import type { InvoiceOrg } from '$lib/invoice';
	import LogoUploader from './LogoUploader.svelte';

	interface Props {
		/** Current settings, or null the first time. */
		org: InvoiceOrg | null;
		/** Result of a failed save: message plus the submitted values. */
		failure?: ({ error: string } & Partial<InvoiceOrg>) | null;
		/** Shown only when there are saved settings to go back to. */
		oncancel?: () => void;
		onsaved: () => void;
	}

	let { org, failure, oncancel, onsaved }: Props = $props();

	/** What the inputs show: the values from a failed save, else the saved settings. */
	const values = $derived(failure ?? org);

	// Initial value only; the uploader owns it while the form is open.
	// svelte-ignore state_referenced_locally
	let logoUrl = $state(failure?.logo_url ?? org?.logo_url ?? '');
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
		return async ({ update, result }) => {
			await update();
			saving = false;
			if (result.type === 'success') onsaved();
		};
	}}
>
	{#if failure?.error}
		<div class="mb-3 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-danger">
			{failure.error}
		</div>
	{/if}

	<div class="bg-card border border-border rounded-xl p-4 space-y-3">
		<LogoUploader bind:url={logoUrl} />

		<div>
			<label for="business_name" class={labelClass}>Business name</label>
			<input
				id="business_name"
				name="business_name"
				type="text"
				value={values?.business_name ?? ''}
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
				value={values?.abn ?? ''}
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
					value={values?.phone ?? ''}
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
					value={values?.email ?? ''}
					placeholder="hello@business.com.au"
					class={inputClass}
				/>
			</div>
		</div>

		<AuAddressFields
			values={values ?? {}}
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
