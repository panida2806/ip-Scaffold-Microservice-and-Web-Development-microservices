import { checkCatalogDb } from "./db/client";
import { catalogConfig } from "./config";

export function createCatalogApp() {
  return {
    fetch(req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/health") {
        const dbReady = checkCatalogDb();
        return Response.json(
          {
            service: catalogConfig.serviceName,
            status: dbReady ? "ok" : "error",
            database: catalogConfig.databasePath,
          },
          { status: dbReady ? 200 : 503 },
        );
      }
      return new Response("Not Found", { status: 404 });
    },
  };
}
