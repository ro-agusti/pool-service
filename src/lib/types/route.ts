export interface RouteStop {
	visitId: string;
	status: string;
	customerName: string | null;
	address: string | null;
	suburb: string | null;
	lat: number | null;
	lng: number | null;
	arrival: string | null;
	travelMins: number | null;
	distanceMeters: number | null;
}

export interface RouteOrigin {
	lat: number;
	lng: number;
	label: string;
}
