<!--
	Stroke icons used across the app (Feather style, 24×24 viewBox, `currentColor`).
	Set the colour with a text-* class, or `stroke` for a fixed colour.
-->
<script lang="ts" module>
	export type IconName =
		| 'chevron-left'
		| 'chevron-right'
		| 'chevron-down'
		| 'chevron-up'
		| 'x'
		| 'plus'
		| 'check'
		| 'alert-circle'
		| 'edit'
		| 'trash'
		| 'eye'
		| 'file-text'
		| 'mail'
		| 'crosshair'
		| 'globe'
		| 'search'
		| 'navigation'
		| 'phone'
		| 'check-square'
		| 'x-circle'
		| 'eye-off'
		| 'calendar'
		| 'users'
		| 'settings'
		| 'download'
		| 'image'
		| 'map'
		| 'log-out';
</script>

<script lang="ts">
	interface Props {
		name: IconName;
		size?: number;
		/** Overrides `currentColor`. */
		stroke?: string;
		strokeWidth?: number;
		class?: string;
	}

	let {
		name,
		size = 16,
		stroke = 'currentColor',
		strokeWidth = 2,
		class: className = ''
	}: Props = $props();
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	width={size}
	height={size}
	fill="none"
	{stroke}
	stroke-width={strokeWidth}
	stroke-linecap="round"
	stroke-linejoin="round"
	viewBox="0 0 24 24"
	class={className}
	aria-hidden="true"
>
	{#if name === 'chevron-left'}
		<polyline points="15 18 9 12 15 6" />
	{:else if name === 'chevron-right'}
		<polyline points="9 18 15 12 9 6" />
	{:else if name === 'chevron-down'}
		<polyline points="6 9 12 15 18 9" />
	{:else if name === 'chevron-up'}
		<polyline points="18 15 12 9 6 15" />
	{:else if name === 'x'}
		<line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
	{:else if name === 'plus'}
		<line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
	{:else if name === 'check'}
		<polyline points="20 6 9 17 4 12" />
	{:else if name === 'alert-circle'}
		<circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line
			x1="12"
			y1="16"
			x2="12.01"
			y2="16"
		/>
	{:else if name === 'edit'}
		<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path
			d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
		/>
	{:else if name === 'trash'}
		<polyline points="3 6 5 6 21 6" /><path
			d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"
		/><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
	{:else if name === 'eye'}
		<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
	{:else if name === 'file-text'}
		<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline
			points="14 2 14 8 20 8"
		/><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" />
	{:else if name === 'mail'}
		<path
			d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"
		/><polyline points="22,6 12,13 2,6" />
	{:else if name === 'crosshair'}
		<circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="3" /><line
			x1="12"
			y1="2"
			x2="12"
			y2="5"
		/><line x1="12" y1="19" x2="12" y2="22" /><line x1="2" y1="12" x2="5" y2="12" /><line
			x1="19"
			y1="12"
			x2="22"
			y2="12"
		/>
	{:else if name === 'globe'}
		<circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path
			d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"
		/>
	{:else if name === 'search'}
		<circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
	{:else if name === 'navigation'}
		<polygon points="3 11 22 2 13 21 11 13 3 11" />
	{:else if name === 'phone'}
		<path
			d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.64 3.43 2 2 0 0 1 3.6 1.25h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 8.91a16 16 0 0 0 6.06 6.06l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"
		/>
	{:else if name === 'check-square'}
		<path d="M9 11l3 3L22 4" /><path
			d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"
		/>
	{:else if name === 'x-circle'}
		<circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line
			x1="9"
			y1="9"
			x2="15"
			y2="15"
		/>
	{:else if name === 'eye-off'}
		<path
			d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"
		/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line
			x1="1"
			y1="1"
			x2="23"
			y2="23"
		/>
	{:else if name === 'calendar'}
		<rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line
			x1="8"
			y1="2"
			x2="8"
			y2="6"
		/><line x1="3" y1="10" x2="21" y2="10" />
	{:else if name === 'users'}
		<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path
			d="M23 21v-2a4 4 0 0 0-3-3.87"
		/><path d="M16 3.13a4 4 0 0 1 0 7.75" />
	{:else if name === 'settings'}
		<circle cx="12" cy="12" r="3" /><path
			d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"
		/>
	{:else if name === 'download'}
		<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline
			points="7 10 12 15 17 10"
		/><line x1="12" y1="15" x2="12" y2="3" />
	{:else if name === 'image'}
		<rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><polyline
			points="21 15 16 10 5 21"
		/>
	{:else if name === 'map'}
		<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" /><line
			x1="8"
			y1="2"
			x2="8"
			y2="18"
		/><line x1="16" y1="6" x2="16" y2="22" />
	{:else if name === 'log-out'}
		<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line
			x1="21"
			y1="12"
			x2="9"
			y2="12"
		/>
	{/if}
</svg>
