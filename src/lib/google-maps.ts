import { PUBLIC_GOOGLE_MAPS_KEY } from '$env/static/public';

const CALLBACK = '__onGoogleMapsLoaded';

let pending: Promise<typeof google.maps> | null = null;

export function loadGoogleMaps(): Promise<typeof google.maps> {
	if (typeof google !== 'undefined' && google.maps?.places) return Promise.resolve(google.maps);

	pending ??= new Promise((resolve, reject) => {
		(window as unknown as Record<string, () => void>)[CALLBACK] = () => resolve(google.maps);

		const script = document.createElement('script');
		script.src = `https://maps.googleapis.com/maps/api/js?key=${PUBLIC_GOOGLE_MAPS_KEY}&libraries=places&callback=${CALLBACK}`;
		script.async = true;
		script.onerror = () => {
			pending = null;
			reject(new Error('Google Maps failed to load'));
		};
		document.head.appendChild(script);
	});

	return pending;
}

export function circleIcon(fillColor: string, scale = 14): google.maps.Symbol {
	return {
		path: google.maps.SymbolPath.CIRCLE,
		scale,
		fillColor,
		fillOpacity: 1,
		strokeColor: 'white',
		strokeWeight: 2
	};
}

export function escapeHtml(value: unknown): string {
	return String(value ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

export function latLng(p: {
	lat: number | null;
	lng: number | null;
}): google.maps.LatLngLiteral | null {
	return p.lat != null && p.lng != null ? { lat: p.lat, lng: p.lng } : null;
}

export function openDirections(target: {
	lat: number | null;
	lng: number | null;
	address?: string | null;
}): void {
	if (target.lat == null || target.lng == null) return;
	const params = new URLSearchParams({
		api: '1',
		destination: `${target.lat},${target.lng}`,
		destination_place_name: target.address ?? '',
		travelmode: 'driving'
	});
	window.open(`https://www.google.com/maps/dir/?${params}`, '_blank');
}

const AU_STATE_ABBREVIATIONS: Record<string, string> = {
	'New South Wales': 'NSW',
	Victoria: 'VIC',
	Queensland: 'QLD',
	'Western Australia': 'WA',
	'South Australia': 'SA',
	Tasmania: 'TAS',
	'Australian Capital Territory': 'ACT',
	'Northern Territory': 'NT'
};

export interface AuAddress {
	street: string;
	suburb: string | null;
	state: string | null;
	postcode: string | null;
}

export function parseAuAddress(components: google.maps.GeocoderAddressComponent[]): AuAddress {
	let number = '';
	let route = '';
	const address: AuAddress = { street: '', suburb: null, state: null, postcode: null };
	for (const c of components) {
		switch (c.types[0]) {
			case 'street_number':
				number = c.long_name;
				break;
			case 'route':
				route = c.long_name;
				break;
			case 'locality':
				address.suburb = c.long_name;
				break;
			case 'administrative_area_level_1':
				address.state = AU_STATE_ABBREVIATIONS[c.long_name] ?? c.short_name;
				break;
			case 'postal_code':
				address.postcode = c.long_name;
				break;
		}
	}
	address.street = `${number} ${route}`.trim();
	return address;
}

export const DEFAULT_CENTER: google.maps.LatLngLiteral = { lat: -26.65, lng: 153.09 };

export function createMap(
	el: HTMLElement,
	center: google.maps.LatLngLiteral = DEFAULT_CENTER
): google.maps.Map {
	return new google.maps.Map(el, {
		zoom: 11,
		center,
		mapTypeControl: false,
		streetViewControl: false,
		fullscreenControl: false,
		styles: [
			{ featureType: 'poi', stylers: [{ visibility: 'off' }] },
			{ featureType: 'transit', stylers: [{ visibility: 'off' }] }
		]
	});
}
