// Typed view of the database: the generated types (database.types.ts, from
// `npm run db:types`) with the JSON columns narrowed to the shapes the app writes.
// Import `Database`, `Tables` etc. from here, not from database.types.ts.

import type { MergeDeep } from 'type-fest';
import type { Database as Generated } from './database.types';

/** visit_checklists.chemicals_added — product_id is '' for custom (non-catalogue) lines. */
export interface ChemicalAdded {
	product_id: string;
	name: string;
	unit: string;
	unit_price: number;
	amount: number;
}

/** service_plans.pool_equipment */
export interface PoolEquipment {
	pump: string | null;
	filter: string | null;
	chlorinator: string | null;
}

/** invoices.lines_snapshot */
export interface InvoiceLine {
	name: string;
	qty: number;
	unit: string;
	unit_price: number;
	total: number;
}

/** invoices.org_snapshot — copy of the org_settings row at invoice time. */
export type OrgSnapshot = Generated['public']['Tables']['org_settings']['Row'];

type JsonColumns<Row> = { Row: Row; Insert: Partial<Row>; Update: Partial<Row> };

export type Database = MergeDeep<
	Generated,
	{
		public: {
			Tables: {
				visit_checklists: JsonColumns<{
					tasks_completed: string[] | null;
					chemicals_added: ChemicalAdded[] | null;
					photos: string[] | null;
				}>;
				service_plans: JsonColumns<{ pool_equipment: PoolEquipment | null }>;
				invoices: JsonColumns<{
					lines_snapshot: InvoiceLine[] | null;
					org_snapshot: OrgSnapshot | null;
				}>;
			};
		};
	}
>;

export type Tables<T extends keyof Database['public']['Tables']> =
	Database['public']['Tables'][T]['Row'];

/** Water-test columns of visit_checklists. */
export type WaterParamKey =
	| 'ph'
	| 'chlorine'
	| 'alkalinity'
	| 'stabiliser'
	| 'salt'
	| 'calcium_hardness';
