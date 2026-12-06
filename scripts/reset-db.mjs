// Supprime la base locale : elle sera recréée et pré-peuplée au prochain démarrage.
import fs from "node:fs";
for (const f of ["data/ghadi.db", "data/ghadi.db-wal", "data/ghadi.db-shm"]) {
  if (fs.existsSync(f)) fs.rmSync(f);
}
console.log("Base réinitialisée. Lance `npm run dev` : les données de démo seront recréées.");
