<!-- Centered auth screen: ClearWave logo, subtitle, a card with the form, and a footer line. -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		subtitle: string;
		children: Snippet;
		/** Line under the card, e.g. "Don't have an account? Sign up". */
		footer: Snippet;
	}

	let { subtitle, children, footer }: Props = $props();
</script>

<div class="min-h-screen bg-surface flex items-center justify-center p-4">
	<div class="w-full max-w-sm">
		<div class="text-center mb-8">
			<a href="/" class="inline-flex items-center gap-2 mb-2">
				<div class="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
					<span class="text-white text-sm font-bold">C</span>
				</div>
				<span class="text-xl font-semibold text-text">ClearWave</span>
			</a>
			<p class="text-muted text-sm">{subtitle}</p>
		</div>

		<div class="bg-card border border-border rounded-xl p-6 shadow-sm">
			{@render children()}
		</div>

		<p class="text-center text-sm text-muted mt-4">
			{@render footer()}
		</p>
	</div>
</div>
