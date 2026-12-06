import fs from "node:fs";
import path from "node:path";
import { openDb, one, type DB } from "./index";
import { seed, seedDemo } from "./seed";

/**
 * Instance partagée du serveur — créée au premier accès.
 * Base neuve : seulement les formules d'abonnement et le compte admin.
 * Données de démonstration : ajoutées dès que le fichier témoin data/.demo existe (`npm run db:demo`),
 * même serveur lancé, puis le témoin est supprimé.
 */
const g = globalThis as unknown as { __ghadiDb?: DB };
const DIR = path.join(process.cwd(), "data");
const FLAG = path.join(DIR, ".demo");

export const hasDemoData = (db: DB) => Boolean(one(db, "SELECT 1 FROM users WHERE email = 'salma@ghadi.ma'"));

export function getDb(): DB {
  if (!g.__ghadiDb) {
    const db = openDb(process.env.DATABASE_FILE ?? path.join(DIR, "ghadi.db"));
    const count = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users");
    if (!count || count.n === 0) seed(db);
    g.__ghadiDb = db;
  }
  const db = g.__ghadiDb;
  if (fs.existsSync(FLAG)) {
    try {
      fs.rmSync(FLAG);
      if (!hasDemoData(db)) seedDemo(db);
    } catch (e) {
      console.error("[demo]", e);
    }
  }
  return db;
}
