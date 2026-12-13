// Shapes shared by the visits page load and its components.

/** One technician's workload on a day of the weekly coverage view. */
export interface TechCoverage {
	techId: string;
	techName: string | null;
	worksThisDay: boolean;
	/** Why this is a conflict (day off but has visits), or null. */
	conflictReason: string | null;
	visits: number;
	suburbs: string[];
}

/** A day of the weekly coverage view (admin only). */
export interface CoverageDay {
	date: string;
	dow: number;
	techGroups: TechCoverage[];
	unassigned: number;
}
