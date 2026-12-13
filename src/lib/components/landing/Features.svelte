<!-- "Everything in one app": the four main features. -->
<script lang="ts">
	import checklistImg from '$lib/assets/landing/checklist.png';
	import invoiceImg from '$lib/assets/landing/invoice.png';
	import routeImg from '$lib/assets/landing/route.png';
	import visitsImg from '$lib/assets/landing/visits.png';
	import FeatureRow, { type Feature } from './FeatureRow.svelte';

	// An "Offline" feature (works without signal, syncs later, installable) is left out until the
	// PWA is complete.
	const features: Feature[] = [
		{
			tag: 'AI Route',
			title: ['Optimised route,', 'every single day'],
			text: 'ClearWave maps your jobs, calculates the fastest order, and tells you exactly where to go next. Less driving, more pools.',
			bullets: [
				'Google Maps route optimisation across all stops',
				'AI "What should I do next?" for real-time decisions',
				'Nearby visits — spot pending pools within 20km',
				'Reorder your day as things change'
			],
			image: routeImg,
			imageAlt: 'Route optimisation'
		},
		{
			tag: 'Smart Checklist',
			title: ['Water test to invoice', 'in seconds'],
			text: 'Log pH, chlorine, alkalinity and salt on-site. ClearWave calculates exact dosing — no guesswork, no charts.',
			bullets: [
				'Automatic dosing recommendations per pool volume',
				'Tick off services and chemicals in one tap',
				'Pricing calculated from your product catalog',
				'Photo upload for each visit'
			],
			image: checklistImg,
			imageAlt: 'Water test checklist',
			imageFirst: true
		},
		{
			tag: 'Schedule',
			title: ['Your full round,', 'always organised'],
			text: 'Set up recurring service plans and ClearWave generates your jobs weeks ahead — so you never miss a pool.',
			bullets: [
				'Weekly, fortnightly and monthly recurrences',
				'Day, week and month views',
				'Backlog of overdue jobs always visible',
				'Reschedule or reassign any visit in one tap'
			],
			image: visitsImg,
			imageAlt: 'Visits schedule'
		},
		{
			tag: 'Invoicing',
			title: ['Invoice ready before', 'you leave the driveway'],
			text: "When the job's done, your invoice is already built. Services and chemicals become line items automatically.",
			bullets: [
				'Invoice auto-generated from checklist data',
				'Download PDF or send by email instantly',
				'Sync directly to Xero — no double entry',
				'Track pending and paid invoices per client'
			],
			image: invoiceImg,
			imageAlt: 'Invoice screen',
			imageFirst: true
		}
	];
</script>

<div id="features" class="max-w-5xl mx-auto px-6 py-20 w-full">
	<div class="text-center mb-14">
		<p class="text-xs font-semibold tracking-widest uppercase text-primary mb-3">Features</p>
		<h2 class="text-4xl font-bold text-slate-900 tracking-tight mb-4">Everything in one app</h2>
		<p class="text-lg text-slate-500 max-w-lg mx-auto leading-relaxed">
			Stop juggling spreadsheets, WhatsApp and paper job sheets. ClearWave does it all.
		</p>
	</div>

	{#each features as feature (feature.tag)}
		<FeatureRow {feature} />
	{/each}
</div>
