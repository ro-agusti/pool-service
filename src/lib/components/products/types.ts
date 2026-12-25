export interface Product {
	id: string;
	name: string;
	unit: string;
	unit_price: number;
	is_chemical: boolean | null;
}

export const PRODUCT_UNITS = ['unit', 'kg', 'g', 'L', 'mL', 'tab'] as const;
