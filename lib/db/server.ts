import path from "node:path";
import { openDb, one, type DB } from "./index";
import { seed } from "./seed";

/** Instance partagée du serveur — créée et pré-peuplée au premier accès. */
const g = globalThis as unknown as { __ghadiDb?: DB };

export function getDb(): DB {
  if (!g.__ghadiDb) {
    const file = process.env.DATABASE_FILE ?? path.join(process.cwd(), "data", "ghadi.db");
    const db = openDb(file);
    const count = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users");
    if (!count || count.n === 0) seed(db);
    g.__ghadiDb = db;
  }
  return g.__ghadiDb;
}
