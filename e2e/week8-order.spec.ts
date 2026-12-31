import { expect, test } from '@playwright/test';

test.describe('Week 8 mock order E2E', () => {
	test('renders catalog, quantity input, and submit button', async ({ page }) => {
		await page.goto('/week8');

		await expect(page.getByRole('heading', { name: /สั่งซื้อสินค้าจำลอง/i })).toBeVisible();
		await expect(page.locator('#productId')).toBeVisible();
		await expect(page.locator('#quantity')).toBeVisible();
		await expect(page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' })).toBeEnabled();
	});

	test('blocks invalid quantities on client without sending POST', async ({ page }) => {
		await page.goto('/week8');

		let postCount = 0;
		page.on('request', (req) => {
			if (req.url().includes('/api/week8/orders') && req.method() === 'POST') {
				postCount += 1;
			}
		});

		for (const badQty of ['0', '100', '-1', '1.5']) {
			await page.locator('#quantity').fill(badQty);
			await page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click();

			await expect(page.locator('[data-status="error"]')).toHaveText(
				'กรุณาระบุจำนวนตั้งแต่ 1 ถึง 99'
			);
			await expect(page.getByRole('heading', { name: 'สรุปคำสั่งซื้อ' })).toHaveCount(0);
		}

		expect(postCount).toBe(0);
	});

	test('submits valid order (201), shows summary, and clears on reload', async ({ page }) => {
		await page.goto('/week8');

		await page.locator('#productId').selectOption('notebook');
		await page.locator('#quantity').fill('2');

		const [response] = await Promise.all([
			page.waitForResponse(
				(res) => res.url().includes('/api/week8/orders') && res.request().method() === 'POST'
			),
			page.getByRole('button', { name: 'ส่งคำสั่งซื้อ' }).click()
		]);

		expect(response.status()).toBe(201);
		const body = await response.json();
		expect(body.orderStatus).toBe('CREATED');
		expect(body.totalPrice).toBe(258);
		expect(body.persistence).toBe('none');

		await expect(page.getByRole('heading', { name: 'สรุปคำสั่งซื้อ' })).toBeVisible();
		await expect(page.getByText(/ยอดรวม: 258 บาท/)).toBeVisible();

		await page.reload();
		await expect(page.getByRole('heading', { name: 'สรุปคำสั่งซื้อ' })).toHaveCount(0);
	});

	test('returns 422 from mock API for invalid product or quantity', async ({ request }) => {
		const invalidProduct = await request.post('/api/week8/orders', {
			data: { productId: 'missing-item', quantity: 1 }
		});
		expect(invalidProduct.status()).toBe(422);

		const invalidQuantity = await request.post('/api/week8/orders', {
			data: { productId: 'notebook', quantity: 100 }
		});
		expect(invalidQuantity.status()).toBe(422);
	});
});
