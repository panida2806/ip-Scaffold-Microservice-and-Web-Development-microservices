import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { ordersConfig } from "../config";
import * as schema from "./schema";

const sqlite = new Database(ordersConfig.databasePath);

export const ordersDb = drizzle({ client: sqlite, schema });

export function checkOrdersDb(): boolean {
  const probe = sqlite.query("SELECT 1 AS ready").get() as { ready?: number } | null;
  return probe?.ready === 1;
}
