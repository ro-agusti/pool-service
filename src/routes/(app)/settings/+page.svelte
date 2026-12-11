<script lang="ts">
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
</script>

<div>
	<h1 class="text-xl font-semibold text-text mb-6">Settings</h1>

	<div class="bg-card border border-border rounded-xl overflow-hidden">
		<a
			href="/settings/business"
			class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors border-b border-border"
		>
			<div class="flex items-center gap-3">
				<div class="w-8 h-8 rounded-full bg-sky-50 flex items-center justify-center">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="16"
						height="16"
						fill="none"
						stroke="#0ea5e9"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						viewBox="0 0 24 24"
						><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline
							points="9 22 9 12 15 12 15 22"
						/></svg
					>
				</div>
				<div>
					<p class="text-sm font-medium text-text">Business details</p>
					<p class="text-xs text-muted">Name, ABN, contact info and logo</p>
				</div>
			</div>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="16"
				height="16"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6" /></svg
			>
		</a>

		<a
			href="/settings/products"
			class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors border-b border-border"
		>
			<div class="flex items-center gap-3">
				<div class="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="16"
						height="16"
						fill="none"
						stroke="#f59e0b"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						viewBox="0 0 24 24"
						><line x1="12" y1="1" x2="12" y2="23" /><path
							d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"
						/></svg
					>
				</div>
				<div>
					<p class="text-sm font-medium text-text">Products & Pricing</p>
					<p class="text-xs text-muted">Services and chemicals with unit prices</p>
				</div>
			</div>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="16"
				height="16"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6" /></svg
			>
		</a>

		<a
			href="/settings/team"
			class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors border-b border-border"
		>
			<div class="flex items-center gap-3">
				<div class="w-8 h-8 rounded-full bg-violet-50 flex items-center justify-center">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="16"
						height="16"
						fill="none"
						stroke="#7c3aed"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						viewBox="0 0 24 24"
						><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle
							cx="9"
							cy="7"
							r="4"
						/><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg
					>
				</div>
				<div>
					<p class="text-sm font-medium text-text">Team</p>
					<p class="text-xs text-muted">Manage technicians in your organisation</p>
				</div>
			</div>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="16"
				height="16"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6" /></svg
			>
		</a>

		<a
			href="/settings/integrations"
			class="flex items-center justify-between px-4 py-3 hover:bg-surface transition-colors"
		>
			<div class="flex items-center gap-3">
				<div class="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center">
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="16"
						height="16"
						fill="none"
						stroke="#22c55e"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						viewBox="0 0 24 24"
						><path
							d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.102m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
						/></svg
					>
				</div>
				<div>
					<p class="text-sm font-medium text-text">Integrations</p>
					<p class="text-xs text-muted">Connect Xero and other tools</p>
				</div>
			</div>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				width="16"
				height="16"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
				viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6" /></svg
			>
		</a>
	</div>
</div>
