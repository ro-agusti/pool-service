<!-- Password input with a show/hide toggle. -->
<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';

	interface Props {
		value?: string;
		name?: string;
		id?: string;
		placeholder?: string;
		required?: boolean;
		minlength?: number;
		autocomplete?: 'current-password' | 'new-password' | 'off';
		/** Classes of the input (the toggle sits inside it on the right). */
		class?: string;
	}

	let {
		value = $bindable(''),
		name = 'password',
		id,
		placeholder,
		required = false,
		minlength,
		autocomplete,
		class:
			className = 'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary'
	}: Props = $props();

	let visible = $state(false);
</script>

<div class="relative">
	<input
		type={visible ? 'text' : 'password'}
		{name}
		{id}
		bind:value
		{placeholder}
		{required}
		{minlength}
		{autocomplete}
		class="{className} pr-10"
	/>
	<button
		type="button"
		aria-label={visible ? 'Hide password' : 'Show password'}
		onclick={() => (visible = !visible)}
		class="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-text transition-colors"
	>
		<Icon name={visible ? 'eye-off' : 'eye'} size={14} />
	</button>
</div>
