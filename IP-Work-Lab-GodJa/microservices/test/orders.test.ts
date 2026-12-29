import { Database } from "bun:sqlite";
import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/bun-sqlite";
import * as schema from "../src/db/schema";
import {
  assertValidQuantity,
  canCancelOrder,
  cancelOrderForActor,
  createOrder,
  getOrderForActor,
  type OrderDb,
} from "../src/orders";

function createTestDb() {
  const sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON;");

  const drizzleDir = join(import.meta.dir, "../drizzle");
  const migrationFiles = readdirSync(drizzleDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of migrationFiles) {
    const sql = readFileSync(join(drizzleDir, file), "utf8");
    for (const stmt of sql.split("--> statement-breakpoint")) {
      const trimmed = stmt.trim();
      if (trimmed) sqlite.exec(trimmed);
    }
  }

  const db = drizzle(sqlite, { schema });
  return { sqlite, db: db as unknown as OrderDb };
}

describe("Week 8 order rules (pure checks)", () => {
  test("assertValidQuantity accepts integers 1..5", () => {
    for (const q of [1, 2, 3, 4, 5]) {
      expect(() => assertValidQuantity(q)).not.toThrow();
    }
  });

  test("assertValidQuantity rejects out-of-range and non-integer values", () => {
    for (const q of [0, 6, -1, 1.5, Number.NaN]) {
      expect(() => assertValidQuantity(q)).toThrow("INVALID_QUANTITY");
    }
  });

  test("canCancelOrder allows only pending", () => {
    expect(canCancelOrder("pending")).toBe(true);
    expect(canCancelOrder("confirmed")).toBe(false);
    expect(canCancelOrder("cancelled")).toBe(false);
  });
});

describe("Week 8 order transactions (DB integration)", () => {
  test("creates pending order with price snapshot and totalCents", () => {
    const { sqlite, db } = createTestDb();
    const now = new Date("2026-12-29T00:00:00Z");

    sqlite
      .query(
        "INSERT INTO products (id, sku, name, price_cents, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("pen-01", "SKU-PEN-01", "ปากกา", 12900, Math.floor(now.getTime() / 1000));

    const created = createOrder(
      db,
      { actorUserId: "user-a", productId: "pen-01", quantity: 2 },
      { orderId: "ord-1", orderItemId: "item-1", now },
    );

    expect(created.status).toBe("pending");
    expect(created.totalCents).toBe(25800);
  });

  test("keeps price snapshot after catalog price changes", () => {
    const { sqlite, db } = createTestDb();
    const now = new Date("2026-12-29T00:00:00Z");

    sqlite
      .query(
        "INSERT INTO products (id, sku, name, price_cents, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("pen-01", "SKU-PEN-01", "ปากกา", 12900, Math.floor(now.getTime() / 1000));

    createOrder(
      db,
      { actorUserId: "user-a", productId: "pen-01", quantity: 2 },
      { orderId: "ord-1", orderItemId: "item-1", now },
    );

    sqlite.query("UPDATE products SET price_cents = ? WHERE id = ?").run(14900, "pen-01");

    const order = getOrderForActor(db, "ord-1", "user-a");
    expect(order.totalCents).toBe(25800);
  });

  test("rolls back order when product is missing", () => {
    const { sqlite, db } = createTestDb();

    expect(() =>
      createOrder(
        db,
        { actorUserId: "user-a", productId: "missing-01", quantity: 1 },
        { orderId: "ord-bad", orderItemId: "item-bad" },
      ),
    ).toThrow("PRODUCT_NOT_FOUND");

    const countRow = sqlite.query("SELECT COUNT(*) AS c FROM orders").get() as { c: number };
    expect(countRow.c).toBe(0);
  });

  test("enforces ownership on read and allows cancel only from pending", () => {
    const { sqlite, db } = createTestDb();
    const now = new Date("2026-12-29T00:00:00Z");

    sqlite
      .query(
        "INSERT INTO products (id, sku, name, price_cents, created_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run("pen-01", "SKU-PEN-01", "ปากกา", 12900, Math.floor(now.getTime() / 1000));

    createOrder(
      db,
      { actorUserId: "user-a", productId: "pen-01", quantity: 1 },
      { orderId: "ord-1", orderItemId: "item-1", now },
    );

    expect(() => getOrderForActor(db, "ord-1", "user-b")).toThrow("FORBIDDEN_OR_NOT_FOUND");

    const cancelled = cancelOrderForActor(db, "ord-1", "user-a", now);
    expect(cancelled.status).toBe("cancelled");
  });
});