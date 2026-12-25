<script lang="ts">
	import { page } from '$app/state';
	import Icon, { type IconName } from '$lib/components/Icon.svelte';
	import { capitalize } from '$lib/utils/format';
	import type { LayoutData } from './$types';
	import type { Snippet } from 'svelte';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const isAdmin = $derived(data.user?.role === 'admin');

	const allNavItems: { href: string; label: string; adminOnly: boolean; icon: IconName }[] = [
		{ href: '/visits', label: 'Visits', adminOnly: false, icon: 'calendar' },
		{ href: '/route', label: 'Route', adminOnly: false, icon: 'navigation' },
		{ href: '/customers', label: 'Customers', adminOnly: false, icon: 'users' },
		{ href: '/settings', label: 'Settings', adminOnly: true, icon: 'settings' }
	];

	let navItems = $derived(allNavItems.filter((item) => !item.adminOnly || isAdmin));

	function isActive(href: string): boolean {
		return page.url.pathname.startsWith(href);
	}
</script>

{#snippet logo()}
	<a href="/" class="flex items-center gap-2">
		<div class="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
			<span class="text-white text-xs font-bold">C</span>
		</div>
		<span class="font-semibold text-text">ClearWave</span>
	</a>
{/snippet}

<div class="min-h-screen bg-surface">
	<!-- Sidebar — desktop only -->
	<aside
		class="hidden md:flex fixed inset-y-0 left-0 z-40 w-60 flex-col bg-card border-r border-border"
	>
		<div class="px-5 py-4 border-b border-border">
			{@render logo()}
		</div>

		<nav class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
			{#each navItems as item (item.href)}
				<a
					href={item.href}
					aria-current={isActive(item.href) ? 'page' : undefined}
					class="flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors
						{isActive(item.href)
						? 'text-primary bg-primary/10'
						: 'text-muted hover:text-text hover:bg-surface'}"
				>
					<Icon name={item.icon} size={18} />
					{item.label}
				</a>
			{/each}
		</nav>

		<div class="px-3 py-4 border-t border-border">
			<div class="px-3 mb-2 min-w-0">
				<p class="text-sm text-text truncate" title={data.user.email}>{data.user.email}</p>
				<p class="text-xs text-muted">{capitalize(data.user.role)}</p>
			</div>
			<form method="POST" action="/logout">
				<button
					type="submit"
					class="w-full flex items-center gap-3 px-3 py-2 text-sm text-muted rounded-lg hover:text-text hover:bg-surface transition-colors"
				>
					<Icon name="log-out" size={18} />
					Sign out
				</button>
			</form>
		</div>
	</aside>

	<!-- Top bar — mobile only -->
	<div class="md:hidden bg-card border-b border-border px-4 py-3 flex items-center justify-between">
		{@render logo()}
		<form method="POST" action="/logout">
			<button type="submit" class="text-sm text-muted hover:text-text transition-colors"
				>Sign out</button
			>
		</form>
	</div>

	<!-- Content -->
	<div class="md:pl-60">
		<main class="p-4 md:p-6 max-w-5xl mx-auto pb-24 md:pb-6">
			{@render children()}
		</main>
	</div>

	<!-- Bottom nav — mobile only -->
	<nav
		class="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border px-2 py-2 z-50"
	>
		<div class="flex items-center justify-around">
			{#each navItems as item (item.href)}
				<a
					href={item.href}
					aria-current={isActive(item.href) ? 'page' : undefined}
					class="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-colors
						{isActive(item.href) ? 'text-primary' : 'text-muted'}"
				>
					<Icon name={item.icon} size={22} />
					<span class="text-xs font-medium">{item.label}</span>
				</a>
			{/each}
		</div>
	</nav>
</div>
