export const catalogConfig = {
  serviceName: "catalog",
  port: Number(process.env.CATALOG_PORT ?? 3101),
  databasePath: "services/catalog/data/catalog.sqlite",
} as const;
