<script lang="ts">
  import { onMount } from 'svelte'
  import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public'
  import { AU_STATES, POOL_TYPES } from '$lib/constants'
  import { capitalize } from '$lib/utils/format'

  type PropertyValues = {
    address?: string | null
    suburb?: string | null
    state?: string | null
    postcode?: string | null
    pool_type?: string | null
    pool_volume_litres?: number | string | null
    notes?: string | null
  }

  let { values = {}, hint }: { values?: PropertyValues; hint: string } = $props()

  let addressInput: HTMLInputElement
  let suburbInput: HTMLInputElement
  let stateSelect: HTMLSelectElement
  let postcodeInput: HTMLInputElement

  const STATE_ABBREVIATIONS: Record<string, string> = {
    'New South Wales': 'NSW',
    Victoria: 'VIC',
    Queensland: 'QLD',
    'Western Australia': 'WA',
    'South Australia': 'SA',
    Tasmania: 'TAS',
    'Australian Capital Territory': 'ACT',
    'Northern Territory': 'NT'
  }

  onMount(() => {
    const w = window as any
    if (w.google?.maps?.places) {
      initAutocomplete()
      return
    }
    w.initGooglePlaces = initAutocomplete

    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${PUBLIC_GOOGLE_MAPS_KEY}&libraries=places&callback=initGooglePlaces`
    script.async = true
    script.defer = true
    document.head.appendChild(script)
  })

  /** Google Places autocomplete: fills street, suburb, state and postcode from the selected place. */
  function initAutocomplete() {
    const autocomplete = new (window as any).google.maps.places.Autocomplete(addressInput, {
      componentRestrictions: { country: 'au' },
      fields: ['address_components'],
      types: ['address']
    })

    autocomplete.addListener('place_changed', () => {
      const place = autocomplete.getPlace()
      if (!place.address_components) return

      let streetNumber = ''
      let streetName = ''

      for (const component of place.address_components) {
        switch (component.types[0]) {
          case 'street_number':
            streetNumber = component.long_name
            break
          case 'route':
            streetName = component.long_name
            break
          case 'locality':
            suburbInput.value = component.long_name
            break
          case 'administrative_area_level_1':
            stateSelect.value = STATE_ABBREVIATIONS[component.long_name] ?? component.short_name
            break
          case 'postal_code':
            postcodeInput.value = component.long_name
            break
        }
      }

      // Street address only (number + name); suburb/state/postcode have their own fields
      if (streetNumber || streetName) {
        addressInput.value = `${streetNumber} ${streetName}`.trim()
      }
    })
  }
</script>

<div>
  <label for="address" class="form-label">Street address <span class="text-danger">*</span></label>
  <input
    id="address"
    name="address"
    type="text"
    required
    bind:this={addressInput}
    value={values.address ?? ''}
    class="form-input"
    placeholder="Start typing an address..."
  />
</div>

<div class="grid grid-cols-2 gap-3">
  <div>
    <label for="suburb" class="form-label">Suburb</label>
    <input id="suburb" name="suburb" type="text" bind:this={suburbInput} value={values.suburb ?? ''} class="form-input" placeholder="Bondi" />
  </div>
  <div>
    <label for="state" class="form-label">State</label>
    <select id="state" name="state" bind:this={stateSelect} class="form-input">
      {#each AU_STATES as s}
        <option value={s} selected={values.state === s}>{s}</option>
      {/each}
    </select>
  </div>
</div>

<div>
  <label for="postcode" class="form-label">Postcode</label>
  <input
    id="postcode"
    name="postcode"
    type="text"
    maxlength="4"
    bind:this={postcodeInput}
    value={values.postcode ?? ''}
    class="form-input"
    placeholder="2026"
  />
</div>

<div class="grid grid-cols-2 gap-3">
  <div>
    <label for="pool_type" class="form-label">Pool type</label>
    <select id="pool_type" name="pool_type" class="form-input">
      <option value="">— Select —</option>
      {#each POOL_TYPES as t}
        <option value={t} selected={values.pool_type === t}>{capitalize(t)}</option>
      {/each}
    </select>
  </div>
  <div>
    <label for="pool_volume_litres" class="form-label">Volume (L)</label>
    <input
      id="pool_volume_litres"
      name="pool_volume_litres"
      type="number"
      min="0"
      value={values.pool_volume_litres ?? ''}
      class="form-input"
      placeholder="50000"
    />
  </div>
</div>

<div>
  <label for="notes" class="form-label">Notes</label>
  <textarea
    id="notes"
    name="notes"
    rows="2"
    class="form-input resize-none"
    placeholder="Gate code, dog in yard, access notes..."
  >{values.notes ?? ''}</textarea>
</div>

<p class="text-xs text-muted">📍 {hint}</p>
