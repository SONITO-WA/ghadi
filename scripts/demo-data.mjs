// Ajoute les données de démonstration à la base actuelle (sans rien effacer, serveur lancé ou non).
import fs from "node:fs";
fs.mkdirSync("data", { recursive: true });
fs.writeFileSync("data/.demo", "1");
console.log("✓ Données de démo demandées : elles apparaissent au prochain chargement d'une page (serveur lancé ou au prochain `npm run dev`).");
console.log("  Comptes (mot de passe ghadi2026) : salma@ghadi.ma · atlas@ghadi.ma · admin@ghadi.ma");
