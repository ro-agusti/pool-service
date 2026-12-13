<!-- Tap-to-call / tap-to-email rows for a customer. Renders nothing without phone or email. -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';

	let { phone, email }: { phone: string | null | undefined; email: string | null | undefined } =
		$props();
</script>

{#if phone || email}
	<div class="bg-card border border-border rounded-xl divide-y divide-border mb-4">
		{#if phone}
			<a
				href="tel:{phone}"
				class="px-4 py-3 flex items-center gap-3 hover:bg-surface transition-colors"
			>
				<Icon name="phone" stroke="#64748b" />
				<span class="text-sm text-text">{phone}</span>
			</a>
		{/if}
		{#if email}
			<a
				href="mailto:{email}"
				class="px-4 py-3 flex items-center gap-3 hover:bg-surface transition-colors"
			>
				<Icon name="mail" stroke="#64748b" />
				<span class="text-sm text-text">{email}</span>
			</a>
		{/if}
	</div>
{/if}
