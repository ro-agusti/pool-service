<!-- src/routes/(app)/visits/+page.svelte -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import type { PageData } from './$types';
	import { daysInMonth, addDays, dayOfWeek } from '$lib/utils/dates';
	import StatusBadge from '$lib/components/StatusBadge.svelte';
	import { formatTime, formatRecurrence } from '$lib/utils/format';
	import { WEEKDAYS_SHORT } from '$lib/constants';
	import { dayOffReasonOn } from '$lib/utils/availability';

	let { data }: { data: PageData } = $props();
	let {
		visits,
		backlog,
		selectedDate,
		today,
		weekDates,
		weeklyCoverage,
		monthMap,
		monthYear,
		technicians
	} = $derived(data);

	let rescheduleVisitId = $state<string | null>(null);
	let rescheduleDate = $state('');
	let rescheduleTechId = $state('');
	let rescheduleConflict = $derived.by(() => {
		const tech = technicians.find((t) => t.id === rescheduleTechId);
		return tech ? dayOffReasonOn(tech, rescheduleDate) : null;
	});

	/** Conflict if a backlog visit is moved to the selected day with its current technician. */
	function moveConflict(technicianId: string | null): string | null {
		const tech = technicians.find((t) => t.id === technicianId);
		return tech ? dayOffReasonOn(tech, selectedDate) : null;
	}
	let skipVisitId = $state<string | null>(null);
	let skipReason = $state('');

	type View = 'day' | 'week' | 'month';
	const VIEWS: readonly View[] = ['day', 'week', 'month'];
	let view = $derived.by((): View => {
		const v = page.url.searchParams.get('view');
		return VIEWS.find((x) => x === v) ?? 'day';
	});

	/** Navigate keeping the view in the URL (`day` is the default, so it's omitted). */
	function navigate(date: string, nextView: View = view) {
		const viewParam = nextView === 'day' ? '' : `&view=${nextView}`;
		goto(`?date=${date}${viewParam}`, { noScroll: true });
	}

	const days = WEEKDAYS_SHORT;
	const monthNames = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December'
	];

	function formatDate(dateStr: string): string {
		if (dateStr === today) return 'Today';
		const [y, m, d] = dateStr.split('-').map(Number);
		const tmp = new Date(y, m - 1, d);
		const [ty, tm, td] = today.split('-').map(Number);
		const tmw = new Date(ty, tm - 1, td + 1);
		if (tmp.getTime() === tmw.getTime()) return 'Tomorrow';
		return tmp.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });
	}

	let monthGrid = $derived.by(() => {
		const { year: y, month: m } = monthYear;
		const dim = daysInMonth(y, m);
		const firstDay = dayOfWeek(`${y}-${String(m).padStart(2, '0')}-01`);
		const cells: (string | null)[] = Array(firstDay).fill(null);
		for (let d = 1; d <= dim; d++) {
			cells.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
		}
		while (cells.length % 7 !== 0) cells.push(null);
		return cells;
	});

	function changeWeek(offset: number) {
		navigate(addDays(selectedDate, offset * 7));
	}

	function changeMonth(offset: number) {
		const { year: y, month: m } = monthYear;
		let ny = y,
			nm = m + offset;
		if (nm > 12) {
			nm = 1;
			ny++;
		}
		if (nm < 1) {
			nm = 12;
			ny--;
		}
		navigate(`${ny}-${String(nm).padStart(2, '0')}-01`);
	}

	function selectDay(date: string) {
		navigate(date, 'day');
	}
</script>

<div>
	<!-- Toggle -->
	<div class="flex items-center gap-1 mb-4 bg-surface border border-border rounded-lg p-1 w-fit">
		<button
			onclick={() => navigate(selectedDate, 'day')}
			class="px-3 py-1 text-sm rounded-md transition-colors {view === 'day'
				? 'bg-white text-text font-medium shadow-sm'
				: 'text-muted hover:text-text'}"
		>
			Day
		</button>
		<button
			onclick={() => navigate(selectedDate, 'week')}
			class="px-3 py-1 text-sm rounded-md transition-colors {view === 'week'
				? 'bg-white text-text font-medium shadow-sm'
				: 'text-muted hover:text-text'}"
		>
			Week
		</button>
		<button
			onclick={() => navigate(selectedDate, 'month')}
			class="px-3 py-1 text-sm rounded-md transition-colors {view === 'month'
				? 'bg-white text-text font-medium shadow-sm'
				: 'text-muted hover:text-text'}"
		>
			Month
		</button>
	</div>

	<!-- ── WEEK VIEW ── -->
	{#if view === 'week'}
		<div class="mb-4 flex items-center justify-between">
			<div>
				<h1 class="text-xl font-semibold text-text">Weekly coverage</h1>
				<p class="text-sm text-muted">
					{new Date(weekDates[0].date + 'T00:00:00').toLocaleDateString('en-AU', {
						day: 'numeric',
						month: 'short'
					})}
					–
					{new Date(weekDates[6].date + 'T00:00:00').toLocaleDateString('en-AU', {
						day: 'numeric',
						month: 'short'
					})}
				</p>
			</div>
			<div class="flex gap-1">
				<button
					onclick={() => changeWeek(-1)}
					class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="16"
						height="16"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6" /></svg
					>
				</button>
				<button
					onclick={() => changeWeek(1)}
					class="p-2 border border-border rounded-lg text-muted hover:text-text hover:bg-surface transition-colors"
				>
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
				</button>
			</div>
		</div>

		<div class="space-y-3">
			{#each weeklyCoverage ?? [] as day (day.date)}
				{@const dayLabel =
					day.date === today
						? 'Today'
						: new Date(day.date + 'T00:00:00').toLocaleDateString('en-AU', {
								weekday: 'long',
								day: 'numeric',
								month: 'short'
							})}
				{@const totalVisits = day.techGroups.reduce((s, t) => s + t.visits, 0) + day.unassigned}
				<div class="bg-card border border-border rounded-xl overflow-hidden">
					<button
						onclick={() => selectDay(day.date)}
						class="w-full flex items-center justify-between px-4 py-3 border-b border-border hover:bg-surface transition-colors text-left"
					>
						<div class="flex items-center gap-2">
							<p class="text-sm font-semibold text-text">{dayLabel}</p>
							{#if day.date === today}
								<span class="text-xs px-1.5 py-0.5 rounded-full bg-primary/10 text-primary"
									>Today</span
								>
							{/if}
						</div>
						<span class="text-xs text-muted">{totalVisits} visit{totalVisits !== 1 ? 's' : ''}</span
						>
					</button>
					{#if day.unassigned > 0}
						<div class="px-4 py-2 bg-red-50 border-b border-red-100 flex items-center gap-2">
							<svg
								xmlns="http://www.w3.org/2000/svg"
								width="14"
								height="14"
								fill="none"
								stroke="#EF4444"
								stroke-width="2"
								stroke-linecap="round"
								stroke-linejoin="round"
								viewBox="0 0 24 24"
								><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line
									x1="12"
									y1="16"
									x2="12.01"
									y2="16"
								/></svg
							>
							<p class="text-xs text-red-600 font-medium">
								{day.unassigned} unassigned visit{day.unassigned !== 1 ? 's' : ''}
							</p>
						</div>
					{/if}
					<div class="divide-y divide-border">
						{#each day.techGroups as tech (tech.techId)}
							{#if tech.worksThisDay || tech.visits > 0}
								<div
									class="px-4 py-2.5 flex items-start gap-3 {!tech.worksThisDay && tech.visits > 0
										? 'bg-amber-50'
										: ''}"
								>
									<div class="flex-shrink-0 mt-1">
										{#if !tech.worksThisDay && tech.visits > 0}
											<span title={tech.conflictReason ?? 'Day off but has visits'}>⚠️</span>
										{:else if tech.worksThisDay && tech.visits === 0}
											<span class="w-2 h-2 rounded-full bg-slate-200 inline-block"></span>
										{:else}
											<span class="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
										{/if}
									</div>
									<div class="flex-1 min-w-0">
										<div class="flex items-center gap-2 flex-wrap">
											<p class="text-sm font-medium text-text">{tech.techName}</p>
											{#if !tech.worksThisDay && tech.visits === 0}
												<span class="text-xs text-muted">day off</span>
											{:else if tech.worksThisDay && tech.visits === 0}
												<span class="text-xs text-muted">no visits</span>
											{:else}
												<span class="text-xs text-muted"
													>{tech.visits} visit{tech.visits !== 1 ? 's' : ''}</span
												>
											{/if}
											{#if !tech.worksThisDay && tech.visits > 0}
												<span
													class="text-xs px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200"
													>conflict</span
												>
											{/if}
										</div>
										{#if tech.conflictReason}
											<p class="text-xs text-amber-700 mt-0.5">{tech.conflictReason}</p>
										{/if}
										{#if tech.suburbs.length > 0}
											<p class="text-xs text-muted mt-0.5 truncate">{tech.suburbs.join(' · ')}</p>
										{/if}
									</div>
									{#if tech.visits > 0}
										<button
											onclick={() => selectDay(day.date)}
											class="text-xs text-primary hover:underline flex-shrink-0 mt-0.5"
										>
											View →
										</button>
									{/if}
								</div>
							{/if}
						{/each}
					</div>
				</div>
			{/each}
		</div>

		{#if backlog.length > 0}
			<div class="mt-6 mb-3 flex items-center gap-2">
				<h2 class="text-base font-medium text-text">Backlog</h2>
				<span class="text-xs px-1.5 py-0.5 rounded-full bg-red-50 text-danger border border-red-200"
					>{backlog.length}</span
				>
			</div>
			<div class="bg-card border border-border rounded-xl overflow-hidden">
				{#each backlog as visit, i (visit.id)}
					<div class="px-4 py-3 {i !== 0 ? 'border-t border-border' : ''}">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<p class="text-sm font-medium text-text truncate">
									{visit.properties?.customers?.name ?? '—'}
								</p>
								<p class="text-xs text-muted truncate">{visit.properties?.address}</p>
								<p class="text-xs text-danger mt-0.5">
									{new Date(visit.scheduled_date + 'T00:00:00').toLocaleDateString('en-AU', {
										weekday: 'short',
										day: 'numeric',
										month: 'short'
									})}
									{#if visit.skip_reason}· {visit.skip_reason}{/if}
								</p>
							</div>
							<StatusBadge status={visit.status} />
						</div>
					</div>
				{/each}
			</div>
		{/if}

		<!-- ── MONTH VIEW ── -->
	{:else if view === 'month'}
		<div class="bg-card border border-border rounded-xl overflow-hidden mb-6">
			<div class="flex items-center justify-between px-4 py-3 border-b border-border">
				<button
					onclick={() => changeMonth(-1)}
					class="p-1 text-muted hover:text-text transition-colors"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="16"
						height="16"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6" /></svg
					>
				</button>
				<p class="text-sm font-medium text-text">
					{monthNames[monthYear.month - 1]}
					{monthYear.year}
				</p>
				<button
					onclick={() => changeMonth(1)}
					class="p-1 text-muted hover:text-text transition-colors"
				>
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
				</button>
			</div>
			<div class="grid grid-cols-7 border-b border-border">
				{#each days as d (d)}
					<div class="py-2 text-center text-xs text-muted font-medium">{d}</div>
				{/each}
			</div>
			<div class="grid grid-cols-7">
				{#each monthGrid as cell, i (i)}
					{#if cell === null}
						<div
							class="min-h-[52px] {i % 7 !== 6
								? 'border-r'
								: ''} border-b border-border/50 bg-surface/50"
						></div>
					{:else}
						{@const info = monthMap[cell]}
						{@const isSelected = cell === selectedDate}
						{@const isToday = cell === today}
						<button
							onclick={() => navigate(cell)}
							class="min-h-[52px] p-1.5 flex flex-col items-center gap-1 transition-colors {i %
								7 !==
							6
								? 'border-r'
								: ''} border-b border-border/50 {isSelected ? 'bg-primary/10' : 'hover:bg-surface'}"
						>
							<span
								class="w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium {isSelected
									? 'bg-primary text-white'
									: isToday
										? 'text-primary font-bold'
										: 'text-text'}"
							>
								{Number(cell.split('-')[2])}
							</span>
							{#if info}
								<div class="flex gap-0.5 flex-wrap justify-center">
									{#each { length: Math.min(info.total, 4) }, j (j)}
										<span
											class="w-1.5 h-1.5 rounded-full {j < info.completed
												? 'bg-green-500'
												: 'bg-primary'}"
										></span>
									{/each}
									{#if info.total > 4}
										<span class="text-[9px] text-muted leading-none">+{info.total - 4}</span>
									{/if}
								</div>
							{/if}
						</button>
					{/if}
				{/each}
			</div>
		</div>
		<div class="flex items-center gap-4 mb-6 px-1">
			<div class="flex items-center gap-1.5 text-xs text-muted">
				<span class="w-2 h-2 rounded-full bg-primary"></span> Pending
			</div>
			<div class="flex items-center gap-1.5 text-xs text-muted">
				<span class="w-2 h-2 rounded-full bg-green-500"></span> Completed
			</div>
		</div>
		{#if visits.length > 0}
			<div class="mb-3">
				<h2 class="text-base font-medium text-text">{formatDate(selectedDate)}</h2>
				<p class="text-xs text-muted">
					{visits.filter((v) => v.status === 'completed').length}/{visits.length} completed
				</p>
			</div>
			<div class="space-y-2 mb-6">
				{#each visits as visit (visit.id)}
					<a
						href="/visits/{visit.id}"
						class="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3"
					>
						<div class="min-w-0 flex-1">
							<p class="text-sm font-medium text-text truncate">
								{visit.properties?.customers?.name ?? '—'}
							</p>
							<p class="text-xs text-muted truncate">
								{visit.properties?.address}{#if visit.properties?.suburb}, {visit.properties
										.suburb}{/if}
							</p>
							{#if visit.technician_name}<p class="text-xs text-muted mt-0.5">
									👤 {visit.technician_name}
								</p>{/if}
							{#if visit.scheduled_time}<p class="text-xs text-muted mt-0.5">
									{formatTime(visit.scheduled_time)}
								</p>{/if}
						</div>
						<StatusBadge status={visit.status} />
					</a>
				{/each}
			</div>
		{:else if selectedDate}
			<p class="text-sm text-muted text-center py-6">No visits on {formatDate(selectedDate)}</p>
		{/if}

		<!-- ── DAY VIEW ── -->
	{:else}
		<!-- Week strip -->
		<div class="bg-card border border-border rounded-xl mb-6 overflow-hidden">
			<div class="flex items-center justify-between px-4 py-2 border-b border-border">
				<button
					onclick={() => changeWeek(-1)}
					class="p-1 text-muted hover:text-text transition-colors"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="16"
						height="16"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6" /></svg
					>
				</button>
				<p class="text-sm font-medium text-text">
					{new Date(selectedDate + 'T00:00:00').toLocaleDateString('en-AU', {
						month: 'long',
						year: 'numeric'
					})}
				</p>
				<button
					onclick={() => changeWeek(1)}
					class="p-1 text-muted hover:text-text transition-colors"
				>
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
				</button>
			</div>
			<div class="grid grid-cols-7 px-2 py-2">
				{#each weekDates as wd, i (wd.date)}
					<button
						onclick={() => navigate(wd.date)}
						class="flex flex-col items-center gap-1 py-1.5 rounded-lg transition-colors {wd.date ===
						selectedDate
							? 'bg-primary'
							: 'hover:bg-surface'}"
					>
						<span class="text-xs {wd.date === selectedDate ? 'text-white' : 'text-muted'}"
							>{days[i]}</span
						>
						<span
							class="text-sm font-medium {wd.date === selectedDate
								? 'text-white'
								: wd.date === today
									? 'text-primary'
									: 'text-text'}"
						>
							{new Date(wd.date + 'T00:00:00').getDate()}
						</span>
						<span
							class="w-1 h-1 rounded-full {wd.hasVisits
								? wd.date === selectedDate
									? 'bg-white'
									: 'bg-primary'
								: 'bg-transparent'}"
						></span>
					</button>
				{/each}
			</div>
		</div>

		<!-- Day header -->
		<div class="mb-4">
			<h1 class="text-xl font-semibold text-text">{formatDate(selectedDate)}</h1>
			<p class="text-sm text-muted">
				{visits.filter((v) => v.status === 'completed').length}/{visits.length} completed
			</p>
		</div>

		<!-- Visits list -->
		{#if visits.length === 0}
			<div class="bg-card border border-border rounded-xl p-10 text-center text-muted text-sm mb-6">
				No visits scheduled for this day
			</div>
		{:else}
			<div class="space-y-3 mb-6">
				{#each visits as visit (visit.id)}
					<div class="bg-card border border-border rounded-xl overflow-hidden">
						<!-- Visit info -->
						{#if visit.status === 'in_progress' || visit.status === 'completed'}
							<a href="/visits/{visit.id}" class="block px-4 py-3">
								<div class="flex items-start justify-between gap-3">
									<div class="min-w-0">
										<p class="text-sm font-medium text-text truncate">
											{visit.properties?.customers?.name ?? '—'}
										</p>
										<p class="text-xs text-muted mt-0.5 truncate">
											{visit.properties?.address}{#if visit.properties?.suburb}, {visit.properties
													.suburb}{/if}
										</p>
										{#if visit.service_plans}<p class="text-xs text-primary mt-0.5">
												{formatRecurrence(visit.service_plans)}
											</p>{/if}
										{#if visit.technician_name}<p class="text-xs text-muted mt-0.5">
												👤 {visit.technician_name}
											</p>{/if}
										{#if visit.scheduled_time}<p class="text-xs text-muted mt-1">
												{formatTime(visit.scheduled_time)}
											</p>{/if}
									</div>
									<div class="flex flex-col items-end gap-1 flex-shrink-0">
										<StatusBadge status={visit.status} />
										{#if visit.invoices?.[0]}
											<span
												class="text-xs px-2 py-0.5 rounded-full border capitalize {visit.invoices[0]
													.status === 'paid'
													? 'bg-green-50 text-green-600 border-green-200'
													: 'bg-amber-50 text-amber-600 border-amber-200'}"
											>
												$ {visit.invoices[0].status}
											</span>
										{/if}
									</div>
								</div>
							</a>
						{:else}
							<div class="px-4 py-3">
								<div class="flex items-start justify-between gap-3">
									<div class="min-w-0">
										<p class="text-sm font-medium text-text truncate">
											{visit.properties?.customers?.name ?? '—'}
										</p>
										<p class="text-xs text-muted mt-0.5 truncate">
											{visit.properties?.address}{#if visit.properties?.suburb}, {visit.properties
													.suburb}{/if}
										</p>
										{#if visit.service_plans}<p class="text-xs text-primary mt-0.5">
												{formatRecurrence(visit.service_plans)}
											</p>{/if}
										{#if visit.technician_name}<p class="text-xs text-muted mt-0.5">
												👤 {visit.technician_name}
											</p>{/if}
										{#if visit.scheduled_time}<p class="text-xs text-muted mt-1">
												{formatTime(visit.scheduled_time)}
											</p>{/if}
									</div>
									<div class="flex flex-col items-end gap-1 flex-shrink-0">
										<StatusBadge status={visit.status} />
										{#if visit.invoices?.[0]}
											<span
												class="text-xs px-2 py-0.5 rounded-full border capitalize {visit.invoices[0]
													.status === 'paid'
													? 'bg-green-50 text-green-600 border-green-200'
													: 'bg-amber-50 text-amber-600 border-amber-200'}"
											>
												$ {visit.invoices[0].status}
											</span>
										{/if}
									</div>
								</div>
							</div>
						{/if}

						<!-- Actions -->
						{#if skipVisitId === visit.id}
							<div class="px-4 pb-3 border-t border-border">
								<form
									method="POST"
									action="?/skipVisit"
									use:enhance={() => {
										return async ({ update }) => {
											await update();
											skipVisitId = null;
											skipReason = '';
										};
									}}
								>
									<input type="hidden" name="visitId" value={visit.id} />
									<p class="text-xs text-muted mt-3 mb-2">Why are you skipping?</p>
									<textarea
										name="skipReason"
										bind:value={skipReason}
										rows="2"
										placeholder="e.g. Gate locked, no access"
										class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary resize-none"
									></textarea>
									<div class="flex gap-2 mt-2">
										<button
											type="submit"
											class="flex-1 py-1.5 bg-slate-100 text-slate-600 text-xs font-medium rounded-lg border border-slate-200 hover:bg-slate-200 transition-colors"
										>
											Confirm skip
										</button>
										<button
											type="button"
											onclick={() => (skipVisitId = null)}
											class="py-1.5 px-3 border border-border text-xs rounded-lg hover:bg-surface transition-colors"
										>
											Cancel
										</button>
									</div>
								</form>
							</div>
						{:else if rescheduleVisitId === visit.id}
							<!-- Reschedule panel -->
							<div class="px-4 pb-4 border-t border-border pt-3">
								<p class="text-xs font-medium text-text mb-3">Reschedule visit</p>
								<form
									method="POST"
									action="?/rescheduleVisit"
									use:enhance={() => {
										return async ({ update }) => {
											await update();
											rescheduleVisitId = null;
										};
									}}
								>
									<input type="hidden" name="visitId" value={visit.id} />
									<div class="grid grid-cols-2 gap-2 mb-3">
										<div>
											<label class="block text-xs text-muted mb-1">New date</label>
											<input
												type="date"
												name="newDate"
												bind:value={rescheduleDate}
												class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
												required
											/>
										</div>
										<div>
											<label class="block text-xs text-muted mb-1">Technician</label>
											<select
												name="newTechId"
												bind:value={rescheduleTechId}
												class="w-full px-3 py-2 text-sm border border-border rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary"
											>
												{#each technicians ?? [] as tech (tech.id)}
													<option value={tech.id}
														>{tech.name}{dayOffReasonOn(tech, rescheduleDate)
															? ' (day off)'
															: ''}</option
													>
												{/each}
											</select>
										</div>
									</div>
									{#if rescheduleConflict}
										<div
											role="alert"
											class="mb-3 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800"
										>
											<p class="font-medium">⚠️ Scheduling conflict</p>
											<p class="mt-0.5">{rescheduleConflict}. Pick another date or technician.</p>
										</div>
									{/if}
									<div class="flex gap-2">
										<button
											type="submit"
											class="flex-1 py-2 text-white text-xs font-medium rounded-lg transition-colors {rescheduleConflict
												? 'bg-amber-500 hover:bg-amber-600'
												: 'bg-primary hover:bg-primary-dark'}"
										>
											{rescheduleConflict ? 'Confirm anyway' : 'Confirm'}
										</button>
										<button
											type="button"
											onclick={() => (rescheduleVisitId = null)}
											class="py-2 px-4 border border-border text-xs rounded-lg hover:bg-surface transition-colors"
										>
											Cancel
										</button>
									</div>
								</form>
							</div>
						{:else if visit.status === 'pending' || visit.status === 'skipped' || visit.status === 'in_progress'}
							<div class="px-4 pb-3 flex gap-2 border-t border-border pt-3">
								{#if visit.status !== 'in_progress'}
									<form method="POST" action="?/startVisit" use:enhance class="flex-1">
										<input type="hidden" name="visitId" value={visit.id} />
										<button
											type="submit"
											class="w-full py-2 bg-primary text-white text-xs font-medium rounded-lg hover:bg-primary-dark transition-colors"
										>
											Start visit
										</button>
									</form>
									<button
										type="button"
										onclick={() => {
											skipVisitId = visit.id;
											skipReason = '';
										}}
										class="py-2 px-4 border border-border text-xs text-muted rounded-lg hover:bg-surface transition-colors"
									>
										Skip
									</button>
								{/if}
								<button
									type="button"
									onclick={() => {
										rescheduleVisitId = visit.id;
										rescheduleDate = selectedDate;
										rescheduleTechId = visit.technician_id ?? '';
									}}
									class="py-2 px-4 border border-border text-xs text-muted rounded-lg hover:bg-surface transition-colors"
								>
									Reschedule
								</button>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}

		<!-- Backlog -->
		{#if backlog.length > 0}
			<div class="mb-3 flex items-center gap-2">
				<h2 class="text-base font-medium text-text">Backlog</h2>
				<span class="text-xs px-1.5 py-0.5 rounded-full bg-red-50 text-danger border border-red-200"
					>{backlog.length}</span
				>
			</div>
			<div class="bg-card border border-border rounded-xl overflow-hidden">
				{#each backlog as visit, i (visit.id)}
					{@const conflict = moveConflict(visit.technician_id)}
					<div class="px-4 py-3 {i !== 0 ? 'border-t border-border' : ''}">
						<div class="flex items-start justify-between gap-3">
							<div class="min-w-0">
								<p class="text-sm font-medium text-text truncate">
									{visit.properties?.customers?.name ?? '—'}
								</p>
								<p class="text-xs text-muted truncate">{visit.properties?.address}</p>
								{#if visit.technician_name}<p class="text-xs text-muted mt-0.5">
										👤 {visit.technician_name}
									</p>{/if}
								{#if conflict}<p class="text-xs text-amber-700 mt-0.5">
										⚠️ {conflict}
									</p>{/if}
								<p class="text-xs text-danger mt-0.5">
									{new Date(visit.scheduled_date + 'T00:00:00').toLocaleDateString('en-AU', {
										weekday: 'short',
										day: 'numeric',
										month: 'short'
									})}
									{#if visit.skip_reason}· {visit.skip_reason}{/if}
								</p>
							</div>
							<div class="flex items-center gap-1 flex-shrink-0">
								<StatusBadge status={visit.status} />
								<form
									method="POST"
									action="?/moveToDay"
									use:enhance={() => {
										return async ({ update }) => {
											await update();
										};
									}}
								>
									<input type="hidden" name="visitId" value={visit.id} />
									<input type="hidden" name="targetDate" value={selectedDate} />
									<button
										type="submit"
										title={conflict ? `Conflict: ${conflict}` : undefined}
										class="px-2 py-1 text-xs border rounded-lg transition-colors {conflict
											? 'text-amber-700 border-amber-300 bg-amber-50 hover:bg-amber-100'
											: 'text-primary border-primary/30 hover:bg-primary/5'}"
									>
										{conflict ? '⚠️ ' : ''}→ {selectedDate === today ? 'Today' : selectedDate}
									</button>
								</form>
								<form
									method="POST"
									action="?/cancelVisit"
									use:enhance={() => {
										return async ({ update }) => {
											await update();
										};
									}}
								>
									<input type="hidden" name="visitId" value={visit.id} />
									<button
										type="submit"
										class="p-1.5 text-muted hover:text-danger border border-border rounded-lg hover:bg-red-50 transition-colors"
									>
										<svg
											xmlns="http://www.w3.org/2000/svg"
											width="14"
											height="14"
											fill="none"
											stroke="currentColor"
											stroke-width="2"
											stroke-linecap="round"
											stroke-linejoin="round"
											viewBox="0 0 24 24"
											><line x1="18" y1="6" x2="6" y2="18" /><line
												x1="6"
												y1="6"
												x2="18"
												y2="18"
											/></svg
										>
									</button>
								</form>
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>
