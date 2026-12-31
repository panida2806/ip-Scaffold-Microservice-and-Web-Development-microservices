import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { catalogConfig } from "../config";
import * as schema from "./schema";

const sqlite = new Database(catalogConfig.databasePath);

export const catalogDb = drizzle({ client: sqlite, schema });

export function checkCatalogDb(): boolean {
  const probe = sqlite.query("SELECT 1 AS ready").get() as { ready?: number } | null;
  return probe?.ready === 1;
}
