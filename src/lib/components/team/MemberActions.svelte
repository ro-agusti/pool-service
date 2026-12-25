<!--
	Status actions for a team member: "Mark as away", "Deactivate account" (non-admins) and
	"Reactivate". Posts to `?/markAway`, `?/deactivate` and `?/reactivate`.
-->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { MemberStatus } from '$lib/utils/availability';
	import ExpandablePanel from './ExpandablePanel.svelte';

	interface Props {
		member: {
			name: string | null;
			role: string;
			status: MemberStatus;
			/** Has a current or upcoming away period (cancelled from the banner). */
			awayPlanned: boolean;
			away_from: string | null;
			away_to: string | null;
		};
		/** Active plans that move to the admin on deactivation. */
		assignedCount: number;
	}

	let { member, assignedCount }: Props = $props();

	let showAway = $state(false);
	let showDeactivate = $state(false);
	let awayFrom = $state('');
	let awayTo = $state('');
	/** Action currently submitting, for the button labels. */
	let pending = $state<'markAway' | 'deactivate' | 'reactivate' | null>(null);

	/** `use:enhance` that tracks `pending` and runs `after` once the page data is updated. */
	function track(action: NonNullable<typeof pending>, after?: () => void): SubmitFunction {
		return () => {
			pending = action;
			return async ({ update }) => {
				await update();
				pending = null;
				after?.();
			};
		};
	}

	const inputClass =
		'w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary';
</script>

{#if member.status === 'deactivated'}
	<div class="bg-card border border-border rounded-xl p-4">
		<p class="text-sm text-muted mb-3">
			This account is deactivated. The technician cannot log in. You can reactivate them at any
			time.
		</p>
		<form method="POST" action="?/reactivate" use:enhance={track('reactivate')}>
			<button
				type="submit"
				disabled={pending === 'reactivate'}
				class="w-full py-2 border border-green-200 text-green-600 bg-green-50 text-sm font-medium rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
			>
				{pending === 'reactivate' ? 'Reactivating…' : '↩ Reactivate account'}
			</button>
		</form>
	</div>
{:else}
	<div class="space-y-3">
		{#if !member.awayPlanned}
			<ExpandablePanel
				bind:open={showAway}
				icon="alert-circle"
				iconColor="#F59E0B"
				title="Mark as away"
				subtitle="Skip visits for a date range"
			>
				<div class="px-4 pb-4 border-t border-border">
					<p class="text-xs text-muted mt-3 mb-3">
						All pending visits in this range will be marked as skipped. You can cancel the away
						period at any time to restore them.
					</p>
					<form
						method="POST"
						action="?/markAway"
						use:enhance={track('markAway', () => (showAway = false))}
					>
						<div class="grid grid-cols-2 gap-3 mb-3">
							<div>
								<label for="away-from" class="block text-xs text-muted mb-1">From</label>
								<input
									id="away-from"
									type="date"
									name="fromDate"
									bind:value={awayFrom}
									required
									class={inputClass}
								/>
							</div>
							<div>
								<label for="away-to" class="block text-xs text-muted mb-1">To</label>
								<input
									id="away-to"
									type="date"
									name="toDate"
									bind:value={awayTo}
									required
									class={inputClass}
								/>
							</div>
						</div>
						<button
							type="submit"
							disabled={pending === 'markAway' || !awayFrom || !awayTo}
							class="w-full py-2 bg-amber-500 text-white text-sm font-medium rounded-lg hover:bg-amber-600 transition-colors disabled:opacity-50"
						>
							{pending === 'markAway' ? 'Saving…' : 'Confirm away period'}
						</button>
					</form>
				</div>
			</ExpandablePanel>
		{/if}

		{#if member.role !== 'admin'}
			<ExpandablePanel
				bind:open={showDeactivate}
				danger
				icon="x-circle"
				iconColor="#EF4444"
				title="Deactivate account"
				subtitle="Reassign all properties and disable login"
			>
				<div class="px-4 pb-4 border-t border-red-200 bg-red-50">
					<div class="mt-3 mb-4 space-y-1.5">
						<p class="text-sm font-medium text-danger">Are you sure?</p>
						<p class="text-xs text-muted">This will:</p>
						<ul class="text-xs text-muted space-y-1 ml-3">
							<li>
								· Reassign all {assignedCount} propert{assignedCount !== 1 ? 'ies' : 'y'} to you
							</li>
							<li>· Move their upcoming visits to you (dates stay the same)</li>
							<li>· Disable {member.name}'s login</li>
						</ul>
						<p class="text-xs text-muted mt-2">You can reactivate them later from this page.</p>
					</div>
					<form method="POST" action="?/deactivate" use:enhance={track('deactivate')}>
						<div class="flex gap-2">
							<button
								type="submit"
								disabled={pending === 'deactivate'}
								class="flex-1 py-2 bg-danger text-white text-sm font-medium rounded-lg hover:opacity-90 transition-colors disabled:opacity-50"
							>
								{pending === 'deactivate' ? 'Deactivating…' : 'Yes, deactivate'}
							</button>
							<button
								type="button"
								onclick={() => (showDeactivate = false)}
								class="py-2 px-4 border border-border bg-white text-sm rounded-lg hover:bg-surface transition-colors"
							>
								Cancel
							</button>
						</div>
					</form>
				</div>
			</ExpandablePanel>
		{/if}
	</div>
{/if}
