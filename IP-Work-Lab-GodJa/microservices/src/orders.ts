import { and, eq } from "drizzle-orm";
import { orderItems, orders, products } from "./db/schema";

export type OrderStatus = "pending" | "cancelled" | "confirmed";

export interface CreateOrderInput {
  actorUserId: string;
  productId: string;
  quantity: number;
}

export interface CreateOrderIds {
  orderId: string;
  orderItemId: string;
  now?: Date;
}

export interface OrderTx {
  insert: (table: typeof orders | typeof orderItems) => {
    values: (value: Record<string, unknown>) => { run: () => unknown };
  };
  select: () => {
    from: (table: typeof products | typeof orders) => {
      where: (condition: unknown) => {
        get: () => Record<string, unknown> | undefined;
      };
    };
  };
  update: (table: typeof orders) => {
    set: (value: Record<string, unknown>) => {
      where: (condition: unknown) => { run: () => unknown };
    };
  };
}

export interface OrderDb extends OrderTx {
  transaction: <T>(fn: (tx: OrderTx) => T) => T;
  select: () => {
    from: (table: typeof products | typeof orders | typeof orderItems) => {
      where: (condition: unknown) => {
        get: () => Record<string, unknown> | undefined;
        all: () => Record<string, unknown>[];
      };
    };
  };
}

export function assertValidQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
    throw new Error("INVALID_QUANTITY");
  }
}

export function canCancelOrder(status: OrderStatus): boolean {
  return status === "pending";
}

export function createOrder(
  db: OrderDb,
  input: CreateOrderInput,
  ids: CreateOrderIds,
) {
  const actorUserId = input.actorUserId.trim();
  const productId = input.productId.trim();
  if (!actorUserId || !productId) {
    throw new Error("INVALID_INPUT");
  }
  assertValidQuantity(input.quantity);

  const now = ids.now ?? new Date();

  return db.transaction((tx) => {
    tx.insert(orders)
      .values({
        id: ids.orderId,
        userId: actorUserId,
        status: "pending" satisfies OrderStatus,
        totalCents: 0,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    const product = tx
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .get() as { id: string; name: string; priceCents: number } | undefined;

    if (!product) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    const totalCents = product.priceCents * input.quantity;

    tx.insert(orderItems)
      .values({
        id: ids.orderItemId,
        orderId: ids.orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCentsSnapshot: product.priceCents,
        quantity: input.quantity,
        createdAt: now,
      })
      .run();

    tx.update(orders)
      .set({ totalCents, updatedAt: now })
      .where(eq(orders.id, ids.orderId))
      .run();

    return {
      id: ids.orderId,
      userId: actorUserId,
      status: "pending" as OrderStatus,
      totalCents,
      item: {
        id: ids.orderItemId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCentsSnapshot: product.priceCents,
        quantity: input.quantity,
      },
    };
  });
}

export function getOrderForActor(db: OrderDb, orderId: string, actorUserId: string) {
  const order = db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, actorUserId)))
    .get() as { id: string; userId: string; status: OrderStatus; totalCents: number } | undefined;

  if (!order) {
    throw new Error("FORBIDDEN_OR_NOT_FOUND");
  }

  const items = db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .all();

  return { ...order, items };
}

export function cancelOrderForActor(
  db: OrderDb,
  orderId: string,
  actorUserId: string,
  now: Date = new Date(),
) {
  return db.transaction((tx) => {
    const order = tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, actorUserId)))
      .get() as { id: string; userId: string; status: OrderStatus; totalCents: number } | undefined;

    if (!order) {
      throw new Error("FORBIDDEN_OR_NOT_FOUND");
    }

    if (!canCancelOrder(order.status)) {
      throw new Error("INVALID_STATE_TRANSITION");
    }

    tx.update(orders)
      .set({ status: "cancelled" satisfies OrderStatus, updatedAt: now })
      .where(eq(orders.id, order.id))
      .run();

    return { ...order, status: "cancelled" as OrderStatus, updatedAt: now };
  });
}