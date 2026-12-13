<!-- A landing feature: tag, two-line title, text and bullets beside a phone screenshot. -->
<script lang="ts" module>
	export interface Feature {
		tag: string;
		/** Rendered on two lines. */
		title: [string, string];
		text: string;
		bullets: string[];
		image: string;
		imageAlt: string;
		/** Screenshot on the left on desktop. */
		imageFirst?: boolean;
	}
</script>

<script lang="ts">
	import CheckList from './CheckList.svelte';

	let { feature }: { feature: Feature } = $props();
</script>

<div class="grid grid-cols-1 md:grid-cols-2 gap-16 items-center mb-20">
	<div class={feature.imageFirst ? 'order-1 md:order-2' : ''}>
		<span
			class="inline-block bg-sky-100 text-sky-700 px-3 py-1 rounded-full text-xs font-semibold mb-4"
			>{feature.tag}</span
		>
		<h3 class="text-3xl font-bold text-slate-900 tracking-tight leading-tight mb-3">
			{feature.title[0]}<br />{feature.title[1]}
		</h3>
		<p class="text-slate-500 leading-relaxed mb-5">{feature.text}</p>
		<CheckList items={feature.bullets} />
	</div>
	<div
		class="rounded-[28px] overflow-hidden border-[6px] border-slate-800 shadow-2xl max-w-[300px] mx-auto {feature.imageFirst
			? 'order-2 md:order-1'
			: ''}"
	>
		<img src={feature.image} alt={feature.imageAlt} class="w-full block" />
	</div>
</div>
