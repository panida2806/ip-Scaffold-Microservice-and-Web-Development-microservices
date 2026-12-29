import { createOrdersApp } from "./app";
import { ordersConfig } from "./config";

const app = createOrdersApp();

Bun.serve({
  port: ordersConfig.port,
  fetch: app.fetch,
});

console.log(
  `[${ordersConfig.serviceName}] listening on http://localhost:${ordersConfig.port} (${ordersConfig.databasePath})`,
);
