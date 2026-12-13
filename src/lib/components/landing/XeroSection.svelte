<!-- "Connected to Xero" section: benefits and the job → invoice → Xero flow. -->
<script lang="ts">
	import CheckList from './CheckList.svelte';
</script>

<div class="bg-slate-50 border-y border-slate-200 py-20 px-6">
	<div class="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
		<div>
			<p class="text-xs font-semibold tracking-widest uppercase text-primary mb-3">Integrations</p>
			<h2 class="text-4xl font-bold text-slate-900 tracking-tight mb-4">Connected to Xero</h2>
			<p class="text-slate-500 leading-relaxed mb-6">
				Most Australian pool businesses already use Xero. ClearWave plugs straight in — invoices,
				contacts and payments stay in sync automatically. No more copying data between apps at the
				end of the day.
			</p>
			<CheckList
				items={[
					'One-click invoice sync from ClearWave to Xero',
					'Import your existing Xero contacts automatically',
					'GST-ready for Australian businesses',
					'No double entry — ever'
				]}
			/>
		</div>
		<div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
			<div
				class="inline-flex items-center gap-3 bg-white border border-slate-200 rounded-xl px-4 py-2.5 mb-5 shadow-sm"
			>
				<div
					class="w-8 h-8 rounded-md bg-[#13B5EA] flex items-center justify-center text-white font-black text-base"
				>
					X
				</div>
				<span class="text-sm font-semibold text-slate-800">Xero connected</span>
				<span class="text-green-500 text-xs font-medium">● Active</span>
			</div>
			<div class="flex items-center gap-3 mb-4">
				<div class="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
					<div class="text-2xl mb-1">🏊</div>
					<div class="text-xs font-medium text-slate-600">Complete job</div>
				</div>
				<div class="text-primary font-bold text-lg">→</div>
				<div class="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-3 text-center">
					<div class="text-2xl mb-1">📄</div>
					<div class="text-xs font-medium text-slate-600">Invoice ready</div>
				</div>
				<div class="text-primary font-bold text-lg">→</div>
				<div class="flex-1 bg-sky-50 border border-[#13B5EA] rounded-xl p-3 text-center">
					<div class="text-[#13B5EA] font-black text-xl mb-1">X</div>
					<div class="text-xs font-medium text-slate-600">Synced</div>
				</div>
			</div>
			<p class="text-xs text-slate-400 text-center">
				Invoices sync in one tap — no copy-paste, no CSV exports
			</p>
		</div>
	</div>
</div>
