<script lang="ts">
	import { MOCK_CATALOG, isValidQuantity } from '../../lib/week8/mockCatalog';
	interface OrderSuccessResponse {
		orderId: string;
		orderStatus: string;
		productId: string;
		productName: string;
		unitPrice: number;
		unitLabel: string;
		quantity: number;
		totalPrice: number;
	}

	type FormStatus = 'idle' | 'submitting' | 'success' | 'error';

	const QUANTITY_ERROR_MESSAGE = 'กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99';

	let productId = $state<string>(MOCK_CATALOG[0]?.id ?? 'notebook');
	let quantityInput = $state<string>('2');
	let status = $state<FormStatus>('idle');
	let statusMessage = $state<string>('');
	let orderSummary = $state<OrderSuccessResponse | null>(null);

	function parseIntegerQuantity(raw: string): number | null {
		const trimmed = raw.trim();
		if (!/^-?\d+$/.test(trimmed)) return null;
		const parsed = Number(trimmed);
		return isValidQuantity(parsed) ? parsed : null;
	}

	async function handleSubmit(event: { preventDefault: () => void }) {
		event.preventDefault();
		if (status === 'submitting') return;

		const parsedQuantity = parseIntegerQuantity(quantityInput);
		if (parsedQuantity === null) {
			status = 'error';
			orderSummary = null;
			statusMessage = QUANTITY_ERROR_MESSAGE;
			return;
		}

		status = 'submitting';
		statusMessage = 'กำลังส่งคำสั่งซื้อ...';
		orderSummary = null;

		try {
			const doFetch = globalThis['fetch'];
			const response = await doFetch('/api/week8/orders', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					productId,
					quantity: parsedQuantity
				})
			});

			const data = await response.json().catch(() => ({}));

			if (response.status === 201) {
				status = 'success';
				orderSummary = data as OrderSuccessResponse;
				statusMessage = `สร้างคำสั่งซื้อสำเร็จ (${orderSummary.orderId})`;
				return;
			}

			if (response.status === 422) {
				status = 'error';
				statusMessage =
					typeof data?.error === 'string'
						? data.error
						: 'กรุณาตรวจสอบสินค้าและจำนวน';
				return;
			}

			status = 'error';
			statusMessage = `เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ (HTTP ${response.status}) กรุณาลองใหม่อีกครั้ง`;
		} catch {
			status = 'error';
			statusMessage = 'ไม่สามารถเชื่อมต่อได้ (network error) กรุณาลองส่งใหม่อีกครั้ง';
		}
	}
</script>

<main>
	<h1>สั่งซื้อสินค้าจำลอง (Week 8)</h1>
	<p>ข้อมูลไม่ถูกบันทึกลงฐานข้อมูลและจะหายเมื่อ reload หน้า</p>

	<form onsubmit={handleSubmit} novalidate>
		<div>
			<label for="productId">สินค้า</label>
			<select id="productId" name="productId" bind:value={productId} disabled={status === 'submitting'}>
				{#each MOCK_CATALOG as item (item.id)}
					<option value={item.id}>{item.name} ({item.unitPrice} บาท/{item.unitLabel})</option>
				{/each}
			</select>
		</div>

		<div>
			<label for="quantity">จำนวน</label>
			<input
				id="quantity"
				name="quantity"
				type="number"
				min="1"
				max="99"
				step="1"
				bind:value={quantityInput}
				disabled={status === 'submitting'}
			/>
		</div>

		<button type="submit" disabled={status === 'submitting'}>
			{status === 'submitting' ? 'กำลังส่งคำสั่งซื้อ...' : 'ส่งคำสั่งซื้อ'}
		</button>
	</form>

	<section role="status" aria-live="polite" aria-atomic="true">
		{#if statusMessage}
			<p data-status={status}>{statusMessage}</p>
		{/if}

		{#if status === 'success' && orderSummary}
			<div>
				<h2>สรุปคำสั่งซื้อ</h2>
				<p>เลขคำสั่งซื้อ: {orderSummary.orderId}</p>
				<p>สถานะ: {orderSummary.orderStatus}</p>
				<p>
					รายการ: {orderSummary.productName} {orderSummary.quantity} {orderSummary.unitLabel}
					(ราคาต่อหน่วย {orderSummary.unitPrice} บาท)
				</p>
				<p>ยอดรวม: {orderSummary.totalPrice} บาท</p>
			</div>
		{/if}
	</section>
</main>