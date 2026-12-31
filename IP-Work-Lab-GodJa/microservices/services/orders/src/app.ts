import { checkOrdersDb } from "./db/client";
import { ordersConfig } from "./config";

export function createOrdersApp() {
  return {
    fetch(req: Request): Response {
      const url = new URL(req.url);
      if (url.pathname === "/health") {
        const dbReady = checkOrdersDb();
        return Response.json(
          {
            service: ordersConfig.serviceName,
            status: dbReady ? "ok" : "error",
            database: ordersConfig.databasePath,
          },
          { status: dbReady ? 200 : 503 },
        );
      }
      return new Response("Not Found", { status: 404 });
    },
  };
}
