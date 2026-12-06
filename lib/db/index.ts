import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export type DB = DatabaseSync;
export type Row = Record<string, unknown>;

const SCHEMA_PATH = path.join(process.cwd(), "lib", "db", "schema.sql");

/** Ouvre une base (fichier ou ":memory:") et applique le schéma. */
export function openDb(file: string): DB {
  if (file !== ":memory:") fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec("PRAGMA foreign_keys = ON;");
  if (file !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA busy_timeout = 5000;");
  }
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf8"));
  return db;
}

const depth = new WeakMap<DB, number>();

/** Transaction atomique (réentrante). Toute erreur annule l'ensemble des écritures. */
export function tx<T>(db: DB, fn: () => T): T {
  const d = depth.get(db) ?? 0;
  if (d > 0) {
    depth.set(db, d + 1);
    try {
      return fn();
    } finally {
      depth.set(db, d);
    }
  }
  db.exec("BEGIN IMMEDIATE");
  depth.set(db, 1);
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  } finally {
    depth.set(db, 0);
  }
}

export function one<T = Row>(db: DB, sql: string, ...params: unknown[]): T | undefined {
  const r = db.prepare(sql).get(...(params as never[]));
  return (r ? { ...r } : undefined) as T | undefined; // objets simples (sérialisables vers les Client Components)
}
export function all<T = Row>(db: DB, sql: string, ...params: unknown[]): T[] {
  return db.prepare(sql).all(...(params as never[])).map((r) => ({ ...r })) as T[];
}
export function run(db: DB, sql: string, ...params: unknown[]) {
  return db.prepare(sql).run(...(params as never[]));
}

export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();
