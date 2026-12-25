<!-- Red alert box for a form action's error message. Renders nothing when there's no message. -->
<script lang="ts">
	let { message, class: className = 'mb-4' }: { message?: string | null; class?: string } =
		$props();
</script>

{#if message}
	<p
		class="{className} rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
		role="alert"
	>
		{message}
	</p>
{/if}
