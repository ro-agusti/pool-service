<script lang="ts">
	import AuthLayout from '$lib/components/auth/AuthLayout.svelte';
	import PasswordInput from '$lib/components/forms/PasswordInput.svelte';
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();
	let loading = $state(false);
</script>

<AuthLayout subtitle="Create your account">
	{#if form?.error}
		<div class="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
			{form.error}
		</div>
	{/if}

	<form
		method="POST"
		use:enhance={() => {
			loading = true;
			return async ({ update }) => {
				await update();
				loading = false;
			};
		}}
	>
		<div class="space-y-4">
			<div>
				<label for="name" class="block text-sm font-medium text-text mb-1">Full name</label>
				<input
					id="name"
					name="name"
					type="text"
					required
					value={form?.name ?? ''}
					class="w-full px-3 py-2 rounded-lg border border-border bg-white text-text text-sm
                     focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
					placeholder="Jane Smith"
				/>
			</div>

			<div>
				<label for="email" class="block text-sm font-medium text-text mb-1">Email</label>
				<input
					id="email"
					name="email"
					type="email"
					required
					value={form?.email ?? ''}
					class="w-full px-3 py-2 rounded-lg border border-border bg-white text-text text-sm
                     focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
					placeholder="you@example.com"
				/>
			</div>

			<div>
				<label for="password" class="block text-sm font-medium text-text mb-1">Password</label>
				<PasswordInput
					id="password"
					name="password"
					required
					minlength={8}
					class="w-full px-3 py-2 rounded-lg border border-border bg-white text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
					placeholder="Min. 8 characters"
				/>
			</div>

			<button
				type="submit"
				disabled={loading}
				class="w-full py-2 px-4 rounded-lg bg-primary text-white text-sm font-medium
                   hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
			>
				{loading ? 'Creating account…' : 'Create account'}
			</button>
		</div>
	</form>
	{#snippet footer()}
		Already have an account?
		<a href="/login" class="text-primary hover:underline font-medium">Sign in</a>
	{/snippet}
</AuthLayout>
