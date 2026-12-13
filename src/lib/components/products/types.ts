// Shared by the products settings components.

export interface Product {
	id: string;
	name: string;
	unit: string;
	unit_price: number;
	is_chemical: boolean | null;
}

/** Units a product can be priced in. */
export const PRODUCT_UNITS = ['unit', 'kg', 'g', 'L', 'mL', 'tab'] as const;
