// Shapes shared by the route page and its components.

/** A stop of the day's route, in route order. */
export interface RouteStop {
	visitId: string;
	status: string;
	customerName: string | null;
	address: string | null;
	suburb: string | null;
	lat: number | null;
	lng: number | null;
	/** 'HH:MM' */
	arrival: string | null;
	travelMins: number | null;
	distanceMeters: number | null;
}

/** Where the route starts (address autocomplete or device location). */
export interface RouteOrigin {
	lat: number;
	lng: number;
	label: string;
}
