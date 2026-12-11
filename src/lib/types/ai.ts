// Request/response shapes of POST /api/ai-day, shared by the endpoint and the route page.

export interface AiDayVisit {
	id: string;
	address: string;
	suburb: string;
	customerName: string;
	status: string;
	estimatedArrival: string | null;
	lat: number | null | undefined;
	lng: number | null | undefined;
}

export interface AiDayBacklogVisit {
	id: string;
	address: string;
	suburb: string;
	customerName: string;
	daysOverdue: number;
	lat: number | null | undefined;
	lng: number | null | undefined;
}

export interface AiDayRequest {
	currentLat: number | null;
	currentLng: number | null;
	visits: AiDayVisit[];
	backlog: AiDayBacklogVisit[];
	currentTime: string;
}

export interface AiDaySuggestion {
	suggestion: string;
	reason: string;
	visitId: string | null;
	address: string | null;
	lat: number | null;
	lng: number | null;
}
