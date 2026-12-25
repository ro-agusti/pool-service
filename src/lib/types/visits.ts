export interface TechCoverage {
	techId: string;
	techName: string | null;
	worksThisDay: boolean;
	conflictReason: string | null;
	visits: number;
	suburbs: string[];
}

export interface CoverageDay {
	date: string;
	dow: number;
	techGroups: TechCoverage[];
	unassigned: number;
}
