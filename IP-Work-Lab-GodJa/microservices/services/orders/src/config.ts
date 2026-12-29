export const ordersConfig = {
  serviceName: "orders",
  port: Number(process.env.ORDERS_PORT ?? 3102),
  databasePath: "services/orders/data/orders.sqlite",
} as const;
