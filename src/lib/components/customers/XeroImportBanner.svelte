<!--
	"N new contacts found in Xero": pick contacts to import as customers. Posts to
	`?/importXeroContacts`.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import Spinner from '$lib/components/Spinner.svelte';
	import XeroMark from '$lib/components/XeroMark.svelte';
	import { toggled } from '$lib/utils/sets';

	interface Props {
		contacts: { xeroId: string; name: string; email: string | null; phone: string | null }[];
		ondismiss: () => void;
	}

	let { contacts, ondismiss }: Props = $props();

	let selected = $state<Set<string>>(new Set());
	let importing = $state(false);

	const plural = (n: number) => (n === 1 ? 'contact' : 'contacts');

	/** Contact data keyed by Xero id, as the import action expects. */
	const maps = $derived({
		names: Object.fromEntries(contacts.map((c) => [c.xeroId, c.name])),
		emails: Object.fromEntries(contacts.map((c) => [c.xeroId, c.email])),
		phones: Object.fromEntries(contacts.map((c) => [c.xeroId, c.phone]))
	});
</script>

<div class="mb-5 bg-white border border-[#13B5EA] rounded-xl overflow-hidden">
	<div class="flex items-center justify-between px-4 py-3 bg-sky-50 border-b border-[#13B5EA]/30">
		<div class="flex items-center gap-2">
			<XeroMark size="lg" />
			<p class="text-sm font-medium text-slate-800">
				{contacts.length} new {plural(contacts.length)} found in Xero
			</p>
		</div>
		<button
			aria-label="Dismiss"
			onclick={ondismiss}
			class="text-slate-400 hover:text-slate-600 transition-colors"
		>
			<Icon name="x" />
		</button>
	</div>

	<div class="divide-y divide-border max-h-64 overflow-y-auto">
		{#each contacts as contact (contact.xeroId)}
			<label
				class="flex items-center gap-3 px-4 py-2.5 hover:bg-surface cursor-pointer transition-colors"
			>
				<input
					type="checkbox"
					checked={selected.has(contact.xeroId)}
					onchange={() => (selected = toggled(selected, contact.xeroId))}
					class="w-4 h-4 rounded border-border text-primary accent-primary"
				/>
				<div class="flex-1 min-w-0">
					<p class="text-sm font-medium text-text truncate">{contact.name}</p>
					<p class="text-xs text-muted truncate">
						{contact.email ?? '—'}{contact.phone ? ' · ' + contact.phone : ''}
					</p>
				</div>
			</label>
		{/each}
	</div>

	<div
		class="px-4 py-3 border-t border-border flex items-center justify-between gap-3 bg-surface/50"
	>
		<div class="flex items-center gap-3">
			<button
				onclick={() => (selected = new Set(contacts.map((c) => c.xeroId)))}
				class="text-xs text-primary hover:underline">Select all</button
			>
			<button onclick={() => (selected = new Set())} class="text-xs text-muted hover:underline"
				>None</button
			>
			<span class="text-xs text-muted">{selected.size} selected</span>
		</div>

		{#if selected.size > 0}
			<form
				method="POST"
				action="?/importXeroContacts"
				use:enhance={() => {
					importing = true;
					return async ({ update }) => {
						await update();
						importing = false;
					};
				}}
			>
				{#each [...selected] as id (id)}
					<input type="hidden" name="contactIds" value={id} />
				{/each}
				<input type="hidden" name="contactNames" value={JSON.stringify(maps.names)} />
				<input type="hidden" name="contactEmails" value={JSON.stringify(maps.emails)} />
				<input type="hidden" name="contactPhones" value={JSON.stringify(maps.phones)} />
				<button
					type="submit"
					disabled={importing}
					class="px-4 py-2 bg-[#13B5EA] text-white text-sm font-medium rounded-lg hover:bg-[#0EA0D0] transition-colors disabled:opacity-50 flex items-center gap-2"
				>
					{#if importing}
						<Spinner size={14} />
						Importing…
					{:else}
						Import {selected.size} {plural(selected.size)}
					{/if}
				</button>
			</form>
		{/if}
	</div>
</div>
