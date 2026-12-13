<!-- "Away from … to …" banner with a Cancel away button. Posts to `?/cancelAway`. -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import Icon from '$lib/components/Icon.svelte';
	import { formatDate } from '$lib/utils/format';

	let { from, to }: { from: string; to: string } = $props();

	let cancelling = $state(false);
</script>

<div
	class="mb-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4"
>
	<div class="flex items-center gap-2">
		<Icon name="alert-circle" stroke="#F59E0B" />
		<p class="text-sm text-amber-700">
			Away from <strong>{formatDate(from, 'medium')}</strong> to
			<strong>{formatDate(to, 'medium')}</strong>
		</p>
	</div>
	<form
		method="POST"
		action="?/cancelAway"
		use:enhance={() => {
			cancelling = true;
			return async ({ update }) => {
				await update();
				cancelling = false;
			};
		}}
	>
		<button
			type="submit"
			disabled={cancelling}
			class="text-xs px-3 py-1.5 border border-amber-300 text-amber-700 bg-white rounded-lg hover:bg-amber-100 transition-colors disabled:opacity-50"
		>
			{cancelling ? 'Cancelling…' : 'Cancel away'}
		</button>
	</form>
</div>
