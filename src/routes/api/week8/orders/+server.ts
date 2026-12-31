import { json, type RequestHandler } from '@sveltejs/kit';
import { findMockProduct, isValidQuantity } from '../../../../lib/week8/mockCatalog';

export const POST: RequestHandler = async ({ request }) => {
	let payload: unknown;

	try {
		payload = await request.json();
	} catch {
		return json(
			{
				error: 'รูปแบบข้อมูลคำสั่งซื้อไม่ถูกต้อง',
				details: ['ต้องส่ง JSON ที่มี productId และ quantity']
			},
			{ status: 422 }
		);
	}

	if (!payload || typeof payload !== 'object') {
		return json(
			{
				error: 'ข้อมูลคำสั่งซื้อไม่ถูกต้อง',
				details: ['ต้องระบุ productId และ quantity']
			},
			{ status: 422 }
		);
	}

	const { productId, quantity } = payload as { productId?: unknown; quantity?: unknown };
	const product = findMockProduct(productId);
	const quantityOk = isValidQuantity(quantity);

	if (!product || !quantityOk) {
		const details: string[] = [];
		if (!product) details.push('ไม่พบสินค้าที่ระบุในระบบ');
		if (!quantityOk) details.push('จำนวนต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 99');

		return json(
			{
				error: 'กรุณาตรวจสอบสินค้าและจำนวน',
				details
			},
			{ status: 422 }
		);
	}

	const totalPrice = product.unitPrice * quantity;
	const orderId = `W8-${Date.now().toString(36).toUpperCase()}`;

	return json(
		{
			orderId,
			orderStatus: 'CREATED',
			productId: product.id,
			productName: product.name,
			unitPrice: product.unitPrice,
			unitLabel: product.unitLabel,
			quantity,
			totalPrice,
			persistence: 'none'
		},
		{ status: 201 }
	);
};