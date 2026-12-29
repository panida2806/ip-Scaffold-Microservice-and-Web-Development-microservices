import { createCatalogApp } from "./app";
import { catalogConfig } from "./config";

const app = createCatalogApp();

Bun.serve({
  port: catalogConfig.port,
  fetch: app.fetch,
});

console.log(
  `[${catalogConfig.serviceName}] listening on http://localhost:${catalogConfig.port} (${catalogConfig.databasePath})`,
);
