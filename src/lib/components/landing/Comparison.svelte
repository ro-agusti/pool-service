<!-- "Built for how you actually work": ClearWave vs traditional tools. -->
<script lang="ts">
	// "Works offline on-site" / "Requires internet at all times" rows are left out until the PWA
	// is complete.
	const clearwave = [
		'AI route optimisation',
		'Smart dosing recommendations',
		'Auto-invoice from checklist',
		'Xero integration built-in',
		'No hardware needed',
		'Mobile-first design'
	];
	const traditional = [
		'Manual route planning',
		'Paper or memory for dosing',
		'Invoice typed separately',
		'Manual Xero entry',
		'Hardware subscriptions',
		'Desktop-first, clunky on mobile'
	];
</script>

<div class="max-w-5xl mx-auto px-6 py-20 w-full">
	<div class="text-center mb-12">
		<p class="text-xs font-semibold tracking-widest uppercase text-primary mb-3">Why ClearWave</p>
		<h2 class="text-4xl font-bold text-slate-900 tracking-tight mb-4">
			Built for how you actually work
		</h2>
		<p class="text-lg text-slate-500 max-w-lg mx-auto">
			Other apps were built for office managers. ClearWave was built for the tech with 20 pools to
			clean before 3pm.
		</p>
	</div>
	<div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
		<div class="rounded-2xl p-7 border-2 border-primary bg-sky-50">
			<h4 class="text-base font-bold text-sky-700 mb-4">✦ ClearWave</h4>
			<ul class="space-y-2.5">
				{#each clearwave as item (item)}
					<li class="flex items-center gap-2 text-sm text-slate-600">
						<span class="text-green-500 font-bold">✓</span>{item}
					</li>
				{/each}
			</ul>
		</div>
		<div class="rounded-2xl p-7 border border-slate-200 bg-white">
			<h4 class="text-base font-bold text-slate-400 mb-4">Traditional tools</h4>
			<ul class="space-y-2.5">
				{#each traditional as item (item)}
					<li class="flex items-center gap-2 text-sm text-slate-400">
						<span class="text-slate-300 font-bold">✗</span>{item}
					</li>
				{/each}
			</ul>
		</div>
	</div>
</div>
