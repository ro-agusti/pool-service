<!-- Loading spinner in `currentColor`. -->
<script lang="ts">
	let { size = 16, class: className = '' }: { size?: number; class?: string } = $props();
</script>

<svg
	class="animate-spin {className}"
	xmlns="http://www.w3.org/2000/svg"
	width={size}
	height={size}
	fill="none"
	viewBox="0 0 24 24"
	aria-hidden="true"
	><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" /><path
		class="opacity-75"
		fill="currentColor"
		d="M4 12a8 8 0 018-8v8z"
	/></svg
>
