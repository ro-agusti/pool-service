import type { MergeDeep } from 'type-fest';
import type { Database as Generated } from './database.types';

export interface ChemicalAdded {
	product_id: string;
	name: string;
	unit: string;
	unit_price: number;
	amount: number;
}

export interface PoolEquipment {
	pump: string | null;
	filter: string | null;
	chlorinator: string | null;
}

export interface InvoiceLine {
	name: string;
	qty: number;
	unit: string;
	unit_price: number;
	total: number;
}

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

export type WaterParamKey =
	| 'ph'
	| 'chlorine'
	| 'alkalinity'
	| 'stabiliser'
	| 'salt'
	| 'calcium_hardness';
