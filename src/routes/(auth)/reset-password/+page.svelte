<script lang="ts">
	import Spinner from '$lib/components/Spinner.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import AuthLayout from '$lib/components/auth/AuthLayout.svelte';
	import PasswordInput from '$lib/components/forms/PasswordInput.svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { createClient } from '@supabase/supabase-js';
	import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY } from '$env/static/public';

	let loading = $state(false);
	let sessionReady = $state(false);
	let sessionError = $state('');
	let formError = $state('');
	let success = $state(false);

	let password = $state('');
	let confirm = $state('');

	let supabase: ReturnType<typeof createClient>;

	/** How long to wait for Supabase to exchange the reset link before giving up. */
	const VERIFY_TIMEOUT_MS = 10_000;
	const INVALID_LINK = 'This reset link is invalid or has expired.';

	onMount(() => {
		supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_ANON_KEY);

		// Supabase redirects here with the error in the hash (or query) when the link is bad,
		// e.g. #error=access_denied&error_code=otp_expired&error_description=…
		const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
		if (params.get('error') || params.get('error_code')) {
			sessionError = params.get('error_description')?.replace(/\+/g, ' ') || INVALID_LINK;
			return;
		}

		const {
			data: { subscription }
		} = supabase.auth.onAuthStateChange((event, session) => {
			if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
				sessionReady = true;
			}
		});

		// The link may already have been exchanged before the listener was attached.
		supabase.auth.getSession().then(({ data }) => {
			if (data.session) sessionReady = true;
		});

		const timeout = setTimeout(() => {
			if (!sessionReady) sessionError = INVALID_LINK;
		}, VERIFY_TIMEOUT_MS);

		return () => {
			clearTimeout(timeout);
			subscription.unsubscribe();
		};
	});

	async function handleSubmit() {
		formError = '';

		if (password.length < 6) {
			formError = 'Password must be at least 6 characters';
			return;
		}
		if (password !== confirm) {
			formError = 'Passwords do not match';
			return;
		}

		loading = true;
		const { error } = await supabase.auth.updateUser({ password });

		if (error) {
			loading = false;
			formError = error.message;
		} else {
			// Cerrar sesión client-side para que el servidor arranque limpio
			await supabase.auth.signOut();
			success = true;
			setTimeout(() => goto('/login'), 2000);
		}
	}
</script>

<AuthLayout subtitle="Choose a new password">
	{#if success}
		<div class="text-center py-4">
			<div
				class="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-3"
			>
				<Icon name="check" size={20} stroke="#22c55e" />
			</div>
			<p class="text-sm font-medium text-text mb-1">Password updated!</p>
			<p class="text-xs text-muted">Redirecting to login…</p>
		</div>
	{:else if sessionError}
		<div class="text-center py-4">
			<p class="text-sm text-danger mb-3">{sessionError}</p>
			<a
				href="/forgot-password"
				class="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
			>
				Request new link
			</a>
		</div>
	{:else if !sessionReady}
		<div class="flex flex-col items-center justify-center py-8 gap-3">
			<Spinner size={24} class="text-primary" />
			<p class="text-xs text-muted">Verifying reset link…</p>
		</div>
	{:else}
		{#if formError}
			<div class="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
				{formError}
			</div>
		{/if}

		<div class="space-y-4">
			<div>
				<label for="password" class="block text-sm font-medium text-text mb-1">New password</label>
				<PasswordInput
					id="password"
					bind:value={password}
					required
					class="w-full px-3 py-2 rounded-lg border border-border bg-white text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary"
					placeholder="Min. 6 characters"
				/>
			</div>

			<div>
				<label for="confirm" class="block text-sm font-medium text-text mb-1"
					>Confirm password</label
				>
				<PasswordInput
					id="confirm"
					name="confirm"
					bind:value={confirm}
					required
					class="w-full px-3 py-2 rounded-lg border border-border bg-white text-text text-sm focus:outline-none focus:ring-2 focus:ring-primary"
					placeholder="Repeat your password"
				/>
			</div>

			<button
				onclick={handleSubmit}
				disabled={loading}
				class="w-full py-2 px-4 rounded-lg bg-primary text-white text-sm font-medium
                   hover:bg-primary-dark transition-colors disabled:opacity-50"
			>
				{loading ? 'Updating…' : 'Update password'}
			</button>
		</div>
	{/if}
	{#snippet footer()}
		<a href="/login" class="text-primary hover:underline">← Back to login</a>
	{/snippet}
</AuthLayout>
