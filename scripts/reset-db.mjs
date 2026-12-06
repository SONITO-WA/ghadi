// Remet la base à zéro (et, avec --demo, la recrée avec les données de démonstration : `npm run db:reset -- --demo`).
// Arrête le serveur avant : sous Windows, une base ouverte ne peut pas être supprimée.
import fs from "node:fs";

const demo = process.argv.includes("--demo");
try {
  for (const f of ["data/ghadi.db", "data/ghadi.db-wal", "data/ghadi.db-shm"]) if (fs.existsSync(f)) fs.rmSync(f);
  if (fs.existsSync("data/uploads")) fs.rmSync("data/uploads", { recursive: true });
} catch (e) {
  console.error("✗ Impossible de supprimer la base : arrête d'abord le serveur (Ctrl+C), puis relance cette commande.");
  process.exit(1);
}
fs.mkdirSync("data", { recursive: true });
if (demo) fs.writeFileSync("data/.demo", "1");
console.log(
  demo
    ? "✓ Base vidée. Au prochain `npm run dev`, elle sera recréée AVEC les données de démonstration."
    : "✓ Base vidée (comptes, trajets, réservations, photos). Au prochain `npm run dev`, elle repart avec seulement le compte admin.",
);
