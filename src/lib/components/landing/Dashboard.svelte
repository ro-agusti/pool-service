<!-- Home for signed-in users: greeting and shortcuts to the main sections. -->
<script lang="ts">
	import Icon, { type IconName } from '$lib/components/Icon.svelte';

	let { userName }: { userName: string | null | undefined } = $props();

	const navItems: { href: string; label: string; desc: string; color: string; icon: IconName }[] = [
		{
			href: '/visits',
			label: 'Visits',
			desc: "Today's schedule",
			color: 'bg-sky-50 text-sky-600 border-sky-200',
			icon: 'calendar'
		},
		{
			href: '/route',
			label: 'Route',
			desc: 'Optimized map',
			color: 'bg-violet-50 text-violet-600 border-violet-200',
			icon: 'navigation'
		},
		{
			href: '/customers',
			label: 'Customers',
			desc: 'Clients & pools',
			color: 'bg-emerald-50 text-emerald-600 border-emerald-200',
			icon: 'users'
		},
		{
			href: '/settings',
			label: 'Settings',
			desc: 'Products & pricing',
			color: 'bg-amber-50 text-amber-600 border-amber-200',
			icon: 'settings'
		}
	];

	const hour = new Date().getHours();
	const greeting = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
</script>

<div class="min-h-screen bg-surface flex flex-col">
	<div class="bg-card border-b border-border px-6 py-4 flex items-center justify-between">
		<div class="flex items-center gap-2.5">
			<div class="w-8 h-8 rounded-xl bg-primary flex items-center justify-center">
				<span class="text-white text-sm font-bold">C</span>
			</div>
			<span class="font-semibold text-text text-lg">ClearWave</span>
		</div>
		<form method="POST" action="/logout">
			<button type="submit" class="text-sm text-muted hover:text-text transition-colors"
				>Sign out</button
			>
		</form>
	</div>

	<div class="flex-1 px-4 py-8 max-w-lg mx-auto w-full">
		<div class="mb-8">
			<p class="text-sm text-muted">Good {greeting}</p>
			<h1 class="text-2xl font-semibold text-text mt-0.5">{userName ?? 'Welcome back'} 👋</h1>
		</div>

		<div class="grid grid-cols-2 gap-3">
			{#each navItems as item (item.href)}
				<a
					href={item.href}
					class="bg-card border border-border rounded-2xl p-5 hover:bg-surface transition-colors flex flex-col gap-3"
				>
					<div class="w-10 h-10 rounded-xl border flex items-center justify-center {item.color}">
						<Icon name={item.icon} size={22} />
					</div>
					<div>
						<p class="text-sm font-semibold text-text">{item.label}</p>
						<p class="text-xs text-muted mt-0.5">{item.desc}</p>
					</div>
				</a>
			{/each}
		</div>
	</div>
</div>
