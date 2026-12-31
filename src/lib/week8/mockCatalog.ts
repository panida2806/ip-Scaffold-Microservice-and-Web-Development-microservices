export interface MockProduct {
	id: string;
	name: string;
	unitPrice: number;
	unitLabel: string;
}

export const MOCK_CATALOG: readonly MockProduct[] = [
	{ id: 'notebook', name: 'สมุด', unitPrice: 129, unitLabel: 'เล่ม' },
	{ id: 'pen', name: 'ปากกา', unitPrice: 35, unitLabel: 'ด้าม' },
	{ id: 'sticky-note', name: 'กระดาษโน้ต', unitPrice: 49, unitLabel: 'แพ็ก' }
] as const;

export function findMockProduct(productId: unknown): MockProduct | undefined {
	if (typeof productId !== 'string') return undefined;
	return MOCK_CATALOG.find((item) => item.id === productId);
}

export function isValidQuantity(quantity: unknown): quantity is number {
	return (
		typeof quantity === 'number' &&
		Number.isInteger(quantity) &&
		quantity >= 1 &&
		quantity <= 99
	);
}