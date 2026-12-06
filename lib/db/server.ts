import fs from "node:fs";
import path from "node:path";
import { openDb, one, type DB } from "./index";
import { seed, seedDemo } from "./seed";

/**
 * Instance partagée du serveur — créée au premier accès.
 * Base neuve : seulement les formules d'abonnement et le compte admin.
 * Données de démonstration : uniquement après `npm run db:demo` (fichier témoin data/.demo).
 */
const g = globalThis as unknown as { __ghadiDb?: DB };

export function getDb(): DB {
  if (!g.__ghadiDb) {
    const dir = path.join(process.cwd(), "data");
    const file = process.env.DATABASE_FILE ?? path.join(dir, "ghadi.db");
    const db = openDb(file);
    const count = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users");
    if (!count || count.n === 0) {
      seed(db);
      const flag = path.join(dir, ".demo");
      if (fs.existsSync(flag)) {
        seedDemo(db);
        fs.rmSync(flag);
      }
    }
    g.__ghadiDb = db;
  }
  return g.__ghadiDb;
}
