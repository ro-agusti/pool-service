<script lang="ts">
	import type { PageData } from './$types';
	import Dashboard from '$lib/components/landing/Dashboard.svelte';
	import LandingNav from '$lib/components/landing/LandingNav.svelte';
	import Hero from '$lib/components/landing/Hero.svelte';
	import Features from '$lib/components/landing/Features.svelte';
	import XeroSection from '$lib/components/landing/XeroSection.svelte';
	import Comparison from '$lib/components/landing/Comparison.svelte';
	import LandingFooter from '$lib/components/landing/LandingFooter.svelte';

	let { data }: { data: PageData } = $props();
	let { user, session } = $derived(data);
</script>

{#if session}
	<Dashboard userName={user?.name} />
{:else}
	<div class="min-h-screen bg-white flex flex-col">
		<LandingNav />
		<Hero />
		<Features />
		<XeroSection />
		<Comparison />
		<LandingFooter />
	</div>
{/if}
