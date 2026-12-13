<!-- Landing hero: headline, CTAs, three app screenshots and the proof strip. -->
<script lang="ts">
	import invoiceImg from '$lib/assets/landing/invoice.png';
	import routeImg from '$lib/assets/landing/route.png';
	import visitsImg from '$lib/assets/landing/visits.png';
</script>

<!-- HERO -->
<div class="text-center px-6 pt-20 pb-0 max-w-3xl mx-auto w-full">
	<div
		class="inline-flex items-center gap-1.5 bg-sky-100 text-sky-700 px-4 py-1.5 rounded-full text-xs font-semibold mb-6"
	>
		✦ Built for Australian pool cleaners
	</div>
	<h1 class="text-5xl md:text-6xl font-bold text-slate-900 leading-[1.1] tracking-tight mb-5">
		Run your pool round<br /><span class="text-primary">like a machine.</span>
	</h1>
	<p class="text-lg text-slate-500 max-w-lg mx-auto mb-9 leading-relaxed">
		ClearWave plans your day, optimises your route, logs your water tests, and sends invoices — all
		from your phone, on the road.
	</p>
	<div class="flex items-center justify-center gap-3 flex-wrap mb-16">
		<a
			href="/register"
			class="bg-primary text-white px-7 py-3.5 rounded-xl text-[15px] font-semibold hover:bg-sky-600 transition-colors no-underline"
			>Start for free</a
		>
		<a
			href="#features"
			class="bg-slate-50 text-slate-800 px-7 py-3.5 rounded-xl text-[15px] font-medium border border-slate-200 hover:border-slate-300 transition-colors no-underline"
			>See how it works</a
		>
	</div>
</div>

<!-- HERO SCREENSHOTS -->
<div
	class="flex justify-center items-end gap-5 px-6 bg-gradient-to-b from-white to-slate-100 overflow-hidden"
>
	<div
		class="flex-shrink-0 rounded-[36px] overflow-hidden border-[8px] border-slate-800 shadow-2xl w-[190px] opacity-85 translate-y-10 hidden sm:block"
	>
		<img src={visitsImg} alt="Visits schedule" class="w-full block" />
	</div>
	<div
		class="flex-shrink-0 rounded-[36px] overflow-hidden border-[8px] border-slate-800 shadow-2xl w-[220px]"
	>
		<img src={routeImg} alt="Route map" class="w-full block" />
	</div>
	<div
		class="flex-shrink-0 rounded-[36px] overflow-hidden border-[8px] border-slate-800 shadow-2xl w-[190px] opacity-85 translate-y-10 hidden sm:block"
	>
		<img src={invoiceImg} alt="Invoice" class="w-full block" />
	</div>
</div>

<!-- PROOF STRIP -->
<div class="bg-primary text-white text-center py-4 text-sm font-medium">
	Designed for the Sunshine Coast &amp; beyond &nbsp;·&nbsp;
	<span class="opacity-80">No lock-in contracts &nbsp;·&nbsp; Set up in 5 minutes</span>
</div>
