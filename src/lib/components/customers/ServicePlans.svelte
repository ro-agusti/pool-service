<!--
	"Service plan" section of a property: Active / Inactive / All filter, plan cards, and
	"Add plan" (disabled while a plan is active).
-->
<script lang="ts">
	import type { ComponentProps } from 'svelte';
	import CollapsibleSection from '$lib/components/CollapsibleSection.svelte';
	import SegmentedControl from '$lib/components/SegmentedControl.svelte';
	import ServicePlanCard from './ServicePlanCard.svelte';

	type Plan = ComponentProps<typeof ServicePlanCard>['plan'];

	interface Props {
		plans: Plan[];
		/** `/customers/<id>/properties/<id>` */
		propertyHref: string;
		/** Only admins can add, edit or delete plans. */
		isAdmin: boolean;
	}

	let { plans, propertyHref, isAdmin }: Props = $props();

	type Filter = 'active' | 'inactive' | 'all';
	const FILTERS = [
		{ value: 'active', label: 'Active' },
		{ value: 'inactive', label: 'Inactive' },
		{ value: 'all', label: 'All' }
	] as const;
	const EMPTY: Record<Filter, string> = {
		active: 'No active service plan',
		inactive: 'No inactive plans',
		all: 'No service plans yet'
	};

	let filter = $state<Filter>('active');
	const hasActive = $derived(plans.some((p) => p.active));
	const shown = $derived(
		filter === 'all' ? plans : plans.filter((p) => !!p.active === (filter === 'active'))
	);
</script>

<CollapsibleSection title="Service plan" class="mb-6">
	{#snippet actions()}
		{#if isAdmin && !hasActive}
			<a
				href="{propertyHref}/plans/new"
				class="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
			>
				<span class="text-lg leading-none">+</span>
				<span class="hidden sm:inline">Add plan</span>
			</a>
		{:else if isAdmin}
			<div class="relative group">
				<button
					type="button"
					disabled
					aria-describedby="add-plan-hint"
					class="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 text-slate-400 text-sm font-medium rounded-lg cursor-not-allowed"
				>
					<span class="text-lg leading-none">+</span>
					<span class="hidden sm:inline">Add plan</span>
				</button>
				<div
					id="add-plan-hint"
					role="tooltip"
					class="absolute right-0 top-full mt-1.5 w-56 bg-text text-white text-xs rounded-lg px-3 py-2 hidden group-hover:block z-10 shadow-lg"
				>
					To add a new plan, deactivate the current active plan first.
				</div>
			</div>
		{/if}
	{/snippet}

	<SegmentedControl
		options={FILTERS}
		bind:value={filter}
		label="Plan status"
		class="flex w-fit mb-3"
	/>

	{#if shown.length === 0}
		<div class="bg-card border border-border rounded-xl p-8 text-center text-muted text-sm">
			{EMPTY[filter]}
		</div>
	{:else}
		<div class="bg-card border border-border rounded-xl overflow-hidden divide-y divide-border">
			{#each shown as plan (plan.id)}
				<ServicePlanCard {plan} planHref="{propertyHref}/plans/{plan.id}" {isAdmin} />
			{/each}
		</div>
	{/if}
</CollapsibleSection>
