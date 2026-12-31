import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import { orderItems, orders, products } from "../src/db/schema";
import {
  assertValidQuantity,
  canCancelOrder,
  cancelOrderForActor,
  createOrder,
  getOrderForActor,
  type OrderDb,
  type OrderStatus,
} from "../src/orders";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  const db = drizzle(sqlite, {
    schema: { products, orders, orderItems },
  });
  migrate(db, { migrationsFolder: "./drizzle" });
  return { db, sqlite };
}

function seedProduct(
  sqlite: Database,
  overrides?: Partial<{
    id: string;
    sku: string;
    name: string;
    priceCents: number;
    createdAt: number;
  }>,
) {
  const product = {
    id: overrides?.id ?? "prod-1",
    sku: overrides?.sku ?? "SKU-1",
    name: overrides?.name ?? "Coffee Mug",
    priceCents: overrides?.priceCents ?? 1500,
    createdAt: overrides?.createdAt ?? Date.now(),
  };
  sqlite
    .query(
      `INSERT INTO products (id, sku, name, price_cents, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5)`,
    )
    .run(
      product.id,
      product.sku,
      product.name,
      product.priceCents,
      product.createdAt,
    );
  return product;
}

describe("Week 8 order rules (pure checks)", () => {
  test("1. assertValidQuantity accepts lower bound 1", () => {
    expect(() => assertValidQuantity(1)).not.toThrow();
  });

  test("2. assertValidQuantity accepts upper bound 5", () => {
    expect(() => assertValidQuantity(5)).not.toThrow();
  });

  test("3. assertValidQuantity rejects out-of-range and non-integer values", () => {
    for (const invalid of [0, 6, -1, 1.5, Number.NaN]) {
      expect(() => assertValidQuantity(invalid)).toThrow();
    }
  });

  test("4. canCancelOrder allows pending", () => {
    expect(canCancelOrder("pending")).toBe(true);
  });

  test("5. canCancelOrder rejects non-pending statuses", () => {
    for (const status of ["cancelled", "confirmed"] as OrderStatus[]) {
      expect(canCancelOrder(status)).toBe(false);
    }
  });
});

describe("Week 8 order transactions (DB integration)", () => {
  test("6. creates pending order with price snapshot and totalCents", async () => {
    const { db, sqlite } = createTestDb();
    try {
      const product = seedProduct(sqlite, {
        id: "prod-mug",
        sku: "MUG-01",
        name: "Ceramic Mug",
        priceCents: 2500,
      });

      const created = createOrder(
        db as unknown as OrderDb,
        { actorUserId: "user-a", productId: product.id, quantity: 2 },
        { orderId: "ord-1", orderItemId: "item-1", now: new Date(1700000000000) },
      );

      expect(created.status).toBe("pending");
      expect(created.totalCents).toBe(5000);

      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, created.id));
      expect(items.length).toBe(1);
      expect(items[0]?.productNameSnapshot).toBe("Ceramic Mug");
      expect(items[0]?.unitPriceCentsSnapshot).toBe(2500);
      expect(items[0]?.quantity).toBe(2);
    } finally {
      sqlite.close();
    }
  });

  test("7. keeps price snapshot after catalog price changes", async () => {
    const { db, sqlite } = createTestDb();
    try {
      const product = seedProduct(sqlite, {
        id: "prod-cap",
        sku: "CAP-01",
        name: "Rider Cap",
        priceCents: 1000,
      });

      const created = createOrder(
        db as unknown as OrderDb,
        { actorUserId: "user-a", productId: product.id, quantity: 3 },
        { orderId: "ord-2", orderItemId: "item-2", now: new Date(1700000000000) },
      );

      sqlite
        .query(`UPDATE products SET price_cents = ?1, name = ?2 WHERE id = ?3`)
        .run(9900, "Rider Cap Pro", product.id);

      const fetched = getOrderForActor(db as unknown as OrderDb, created.id, "user-a");
      expect(fetched.totalCents).toBe(3000);

      const items = await db
        .select()
        .from(orderItems)
        .where(eq(orderItems.orderId, created.id));
      expect(items[0]?.unitPriceCentsSnapshot).toBe(1000);
      expect(items[0]?.productNameSnapshot).toBe("Rider Cap");
    } finally {
      sqlite.close();
    }
  });

  test("8. rolls back order when product is missing", async () => {
    const { db, sqlite } = createTestDb();
    try {
      expect(() =>
        createOrder(
          db as unknown as OrderDb,
          { actorUserId: "user-a", productId: "missing-product-id", quantity: 1 },
          { orderId: "ord-3", orderItemId: "item-3", now: new Date(1700000000000) },
        ),
      ).toThrow("PRODUCT_NOT_FOUND");

      const allOrders = await db.select().from(orders);
      const allItems = await db.select().from(orderItems);
      expect(allOrders.length).toBe(0);
      expect(allItems.length).toBe(0);
    } finally {
      sqlite.close();
    }
  });

  test("9. rejects reading another user's order on getOrderForActor", () => {
    const { db, sqlite } = createTestDb();
    try {
      const product = seedProduct(sqlite, {
        id: "prod-glove",
        sku: "GLV-01",
        name: "Gloves",
        priceCents: 1200,
      });

      const created = createOrder(
        db as unknown as OrderDb,
        { actorUserId: "user-a", productId: product.id, quantity: 1 },
        { orderId: "ord-4", orderItemId: "item-4", now: new Date(1700000000000) },
      );

      expect(() =>
        getOrderForActor(db as unknown as OrderDb, created.id, "user-b"),
      ).toThrow("FORBIDDEN_OR_NOT_FOUND");
    } finally {
      sqlite.close();
    }
  });

  test("10. rejects cancelling another user's order or non-pending order", () => {
    const { db, sqlite } = createTestDb();
    try {
      const product = seedProduct(sqlite, {
        id: "prod-vest",
        sku: "VST-01",
        name: "Patch Vest",
        priceCents: 4000,
      });

      const created = createOrder(
        db as unknown as OrderDb,
        { actorUserId: "user-a", productId: product.id, quantity: 1 },
        { orderId: "ord-5", orderItemId: "item-5", now: new Date(1700000000000) },
      );

      expect(() =>
        cancelOrderForActor(db as unknown as OrderDb, created.id, "user-b"),
      ).toThrow("FORBIDDEN_OR_NOT_FOUND");

      const afterOtherUser = getOrderForActor(db as unknown as OrderDb, created.id, "user-a");
      expect(afterOtherUser.status).toBe("pending");

      const cancelled = cancelOrderForActor(
        db as unknown as OrderDb,
        created.id,
        "user-a",
        new Date(1700000005000),
      );
      expect(cancelled.status).toBe("cancelled");

      expect(() =>
        cancelOrderForActor(db as unknown as OrderDb, created.id, "user-a"),
      ).toThrow("INVALID_STATE_TRANSITION");
    } finally {
      sqlite.close();
    }
  });
});