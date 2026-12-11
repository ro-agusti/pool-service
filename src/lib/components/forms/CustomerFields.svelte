<script lang="ts">
	type CustomerValues = Partial<Record<'name' | 'email' | 'phone' | 'notes', string | null>>;

	let { values = {} }: { values?: CustomerValues } = $props();
</script>

<div>
	<label for="name" class="form-label">Full name <span class="text-danger">*</span></label>
	<input
		id="name"
		name="name"
		type="text"
		required
		value={values.name ?? ''}
		class="form-input"
		placeholder="Jane Smith"
	/>
</div>

<div>
	<label for="email" class="form-label">Email</label>
	<input
		id="email"
		name="email"
		type="email"
		value={values.email ?? ''}
		class="form-input"
		placeholder="jane@example.com"
	/>
</div>

<div>
	<label for="phone" class="form-label">Phone</label>
	<input
		id="phone"
		name="phone"
		type="tel"
		value={values.phone ?? ''}
		class="form-input"
		placeholder="04xx xxx xxx"
	/>
</div>

<div>
	<label for="notes" class="form-label">Notes</label>
	<textarea
		id="notes"
		name="notes"
		rows="3"
		class="form-input resize-none"
		placeholder="Any relevant notes about this customer...">{values.notes ?? ''}</textarea
	>
</div>
