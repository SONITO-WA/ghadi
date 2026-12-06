// Installation en une commande pour l'équipe : vérifie Node et crée .env.local (secret de session aléatoire).
import fs from "node:fs";
import crypto from "node:crypto";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`✗ Node ${process.versions.node} détecté : il faut Node 22.13 ou plus récent (https://nodejs.org).`);
  process.exit(1);
}
console.log(`✓ Node ${process.versions.node}`);

if (fs.existsSync(".env.local")) {
  console.log("✓ .env.local existe déjà (non modifié)");
} else {
  const example = fs.readFileSync(".env.example", "utf8");
  const secret = crypto.randomBytes(32).toString("base64url");
  fs.writeFileSync(".env.local", example.replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${secret}`));
  console.log("✓ .env.local créé avec un secret de session aléatoire");
}

console.log(`
Prêt ! Lance l'application :
  npm run dev
puis ouvre http://localhost:3000
Comptes de démo (mot de passe ghadi2026) : salma@ghadi.ma · atlas@ghadi.ma · admin@ghadi.ma`);
